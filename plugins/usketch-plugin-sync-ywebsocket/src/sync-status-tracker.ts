export type SyncState = "loading" | "connecting" | "synced" | "syncing" | "disconnected" | "error";

export interface SyncStatusSnapshot {
	state: SyncState;
	shapeCount: number;
	/**
	 * Timestamp of the most recent activity that touched the snapshot — local
	 * mutations and server syncs alike. Useful for "last activity" displays
	 * but NOT a reliable indicator that the server has acknowledged anything.
	 * For divergence gating use `firstServerSyncAt` instead.
	 */
	lastSyncedAt: number | null;
	/**
	 * Timestamp of the first successful `setConfirmedFromServer(...)` call
	 * (i.e. the first `provider.on("sync", true)` event). Stays `null` until
	 * the server has actually merged its state with us. Set once and never
	 * cleared: a later disconnection should still allow consumers to surface
	 * divergence (offline edits accumulate exactly when the user needs the
	 * warning).
	 */
	firstServerSyncAt: number | null;
	error: string | null;
	/**
	 * Shape IDs present in the local Y.Doc that the server has NOT confirmed.
	 *
	 * Populated by `noteShapeAdded(id, "local")` (a shape created locally that
	 * hasn't been seen by the server yet) and by `noteShapesLoaded(...)` for
	 * pre-connection IndexedDB restoration. Becomes accurate only **after** the
	 * first `setConfirmedFromServer(...)` (`sync` event with `isSynced: true`):
	 * before that, every shape from a persisted Y.Doc looks "local-only" because
	 * we genuinely don't know what the server holds yet.
	 *
	 * Consumers should gate divergence UI on `firstServerSyncAt !== null` so
	 * the warning isn't surfaced during the initial `loading` / `connecting`
	 * phase (every cold start would otherwise look full of "unconfirmed"
	 * shapes). Once that first server sync has happened, the gate stays open
	 * even across later disconnections.
	 */
	unconfirmedShapeIds: readonly string[];
}

export class SyncStatusTracker {
	private snapshot: SyncStatusSnapshot = {
		state: "loading",
		shapeCount: 0,
		lastSyncedAt: null,
		firstServerSyncAt: null,
		error: null,
		unconfirmedShapeIds: [],
	};
	private listeners = new Set<() => void>();
	// Local sources of truth for divergence calculation. Kept private so callers
	// can only mutate via the dedicated methods below.
	private readonly shapeIds = new Set<string>();
	private readonly confirmedShapeIds = new Set<string>();
	// `shapeIds` minus `confirmedShapeIds`, in `shapeIds` order, kept in step by the
	// mutators so a note is O(1) instead of a scan of every id. Turned into the
	// snapshot's array only when the snapshot is read (`unconfirmedStale`): a server
	// sync notes thousands of shapes inside one batch and nobody reads in between.
	private readonly unconfirmedIds = new Set<string>();
	private unconfirmedStale = false;
	// Batch mode: while > 0, mutators skip notification and a single notify is
	// fired when the batch closes. Used by yws-sync to combine `noteShapeAdded`
	// + `update({ shapeCount, lastSyncedAt })` into one render per mutation.
	private batchDepth = 0;
	private batchDirty = false;

	getSnapshot(): SyncStatusSnapshot {
		if (this.unconfirmedStale) {
			this.unconfirmedStale = false;
			this.snapshot = { ...this.snapshot, unconfirmedShapeIds: [...this.unconfirmedIds] };
		}
		return this.snapshot;
	}

	subscribe(listener: () => void): () => void {
		this.listeners.add(listener);
		return () => {
			this.listeners.delete(listener);
		};
	}

	/**
	 * Update the "free-form" snapshot fields (state / shapeCount / lastSyncedAt
	 * / error). The divergence-tracking fields (`unconfirmedShapeIds` and
	 * `firstServerSyncAt`) are intentionally excluded so callers can't bypass
	 * the dedicated APIs and break the invariant that `firstServerSyncAt` is
	 * stamped exactly once on the first server sync.
	 *
	 * @internal
	 */
	update(
		partial: Partial<Omit<SyncStatusSnapshot, "unconfirmedShapeIds" | "firstServerSyncAt">>,
	): void {
		this.snapshot = { ...this.snapshot, ...partial };
		this.notify();
	}

	/**
	 * Replace the "server-confirmed" set with the given IDs. Use this only when
	 * you have authoritative knowledge of which IDs the server has acknowledged
	 * — typically from y-websocket's `provider.on("sync")` event, where the
	 * Y.Map post-merge represents the union of (server view ∪ our uploads), so
	 * every current key IS confirmed.
	 *
	 * Do **not** call this with `shapesMap.keys()` if your transport can't tell
	 * you which keys originated from the server: that would silently confirm
	 * orphaned IndexedDB shapes the server never had, defeating the divergence
	 * detection. Use `markFirstServerSyncObserved()` + the `noteShapeAdded(...,
	 * "remote")` per-key path instead.
	 *
	 * Also stamps `firstServerSyncAt` on the first call so consumers can gate
	 * divergence UI on "have we ever heard back from the server?".
	 */
	setConfirmedFromServer(ids: Iterable<string>): void {
		this.confirmedShapeIds.clear();
		for (const id of ids) this.confirmedShapeIds.add(id);
		// Ensure shapeIds is a superset (ids that exist server-side must exist
		// locally too — they were just merged into our doc).
		for (const id of this.confirmedShapeIds) this.shapeIds.add(id);
		this.unconfirmedIds.clear();
		for (const id of this.shapeIds) {
			if (!this.confirmedShapeIds.has(id)) this.unconfirmedIds.add(id);
		}
		this.markFirstServerSyncObservedInternal();
		this.recompute();
	}

	/**
	 * Stamp `firstServerSyncAt` on the first call without touching the
	 * confirmed set. For transports that can't atomically tell you which
	 * shape IDs the server already knew at sync time (e.g. raw `WsProvider`
	 * without an `onSync` event), this is the right hook: the per-key
	 * `noteShapeAdded(id, "remote")` calls from the Y.Map observer fill in
	 * the confirmed set incrementally.
	 */
	markFirstServerSyncObserved(): void {
		if (this.snapshot.firstServerSyncAt !== null) return;
		this.markFirstServerSyncObservedInternal();
		this.notify();
	}

	private markFirstServerSyncObservedInternal(): void {
		if (this.snapshot.firstServerSyncAt === null) {
			this.snapshot = { ...this.snapshot, firstServerSyncAt: Date.now() };
		}
	}

	/**
	 * Note a shape addition. `source = "remote"` means the shape arrived via the
	 * Yjs provider (server origin), so it's already confirmed. `source = "local"`
	 * means we created it client-side and the server has yet to acknowledge.
	 */
	noteShapeAdded(id: string, source: "local" | "remote"): void {
		this.addShapeId(id, source);
		this.recompute();
	}

	/**
	 * Bulk variant of `noteShapeAdded` for initial load. Avoids the O(n²)
	 * cost of calling the single-shape mutator in a loop (each call would
	 * re-scan `shapeIds` and notify subscribers). Recompute and notify
	 * happen once after all IDs are ingested.
	 */
	noteShapesLoaded(ids: Iterable<string>, source: "local" | "remote"): void {
		for (const id of ids) this.addShapeId(id, source);
		this.recompute();
	}

	noteShapeRemoved(id: string): void {
		this.shapeIds.delete(id);
		this.confirmedShapeIds.delete(id);
		this.unconfirmedIds.delete(id);
		this.recompute();
	}

	private addShapeId(id: string, source: "local" | "remote"): void {
		// A new id goes last in `shapeIds`, so last in `unconfirmedIds` too (order kept).
		// `confirmedShapeIds` is a subset of `shapeIds`, so a new id isn't confirmed yet.
		if (!this.shapeIds.has(id)) {
			this.shapeIds.add(id);
			if (source === "local") this.unconfirmedIds.add(id);
		}
		if (source === "remote") {
			this.confirmedShapeIds.add(id);
			this.unconfirmedIds.delete(id);
		}
	}

	private recompute(): void {
		this.snapshot = { ...this.snapshot, shapeCount: this.shapeIds.size };
		this.unconfirmedStale = true;
		this.notify();
	}

	/**
	 * Combine multiple mutator calls into a single notification. Useful when
	 * the caller wants to e.g. `noteShapeAdded(...)` and `update({ shapeCount })`
	 * back-to-back without paying for two re-renders.
	 *
	 * Re-entrant: nested calls are tolerated, the listeners fire once when the
	 * outermost batch closes.
	 */
	batch<T>(fn: () => T): T {
		this.batchDepth++;
		try {
			return fn();
		} finally {
			this.batchDepth--;
			if (this.batchDepth === 0 && this.batchDirty) {
				this.batchDirty = false;
				this.notify();
			}
		}
	}

	private notify(): void {
		if (this.batchDepth > 0) {
			this.batchDirty = true;
			return;
		}
		for (const listener of this.listeners) listener();
	}
}

import { applyExternal, type BoardStore, type ShapeData } from "@edv4h/usketch-shared";
import {
	bindPermanentRemovals,
	type WsConnectionStatus,
	type WsProviderHandle,
} from "@edv4h/usketch-sync";
import { Awareness } from "y-protocols/awareness";
import { WebsocketProvider } from "y-websocket";
import * as Y from "yjs";
import { SyncStatusTracker } from "./sync-status-tracker.js";
import type { ResolveParamsContext, YwebsocketSyncHandle, YwebsocketSyncOptions } from "./types.js";

function toPlainObject(shape: ShapeData): Record<string, unknown> {
	return JSON.parse(JSON.stringify(shape));
}

// ストアが自前で振る値。古いクライアントの書き込みに無くても消さない。
const STORE_MANAGED_KEYS = new Set(["id", "zIndex", "createdAt", "updatedAt"]);

/**
 * Y.Map の値を正として、`existing` にあって `incoming` に無いキーを `undefined` にした更新を作る。
 * 送信側の `toPlainObject` は `undefined` のキーを落とすので、受信側で「無いキー＝削除」と扱わないと
 * `updateShape` のマージで古い値（ungroup 後の `parentId` など）が残る。
 */
function toReplacingUpdates(existing: ShapeData, incoming: ShapeData): Partial<ShapeData> {
	const updates: Record<string, unknown> = { ...incoming };
	for (const key of Object.keys(existing)) {
		if (!(key in incoming) && !STORE_MANAGED_KEYS.has(key)) updates[key] = undefined;
	}
	return updates as Partial<ShapeData>;
}

type ProviderState = {
	provider: WebsocketProvider;
	unbind: () => void;
};

export function createYwebsocketSync(
	store: BoardStore,
	options: YwebsocketSyncOptions,
): YwebsocketSyncHandle {
	const {
		url,
		roomName,
		shapesMapKey = "shapes",
		resolveParams,
		onCloseCode,
		idleTimeoutMs = 0,
		autoConnect = true,
		doc: providedDoc,
		WebSocketPolyfill,
		shouldSync,
	} = options;

	const doc = providedDoc ?? new Y.Doc();
	const ownsDoc = providedDoc === undefined;
	const shapesMap = doc.getMap<Record<string, unknown>>(shapesMapKey);
	const status = new SyncStatusTracker();

	// Two distinct sets, both only allocated when a `shouldSync` filter is in play.
	//
	// `observedIds` tracks every id present in the Y.Map (regardless of who put
	// it there — local mutation we accepted, remote update, or a key inherited
	// from a pre-loaded Y.Doc). It gates `shape:removed`: removals propagate
	// only for ids the shared doc actually has, so a host bridging in foreign
	// shapes (and removing them locally) doesn't scribble unrelated deletes
	// into the shared doc.
	//
	// `locallyAuthoredIds` is the strict subset that this sync instance wrote
	// itself via the local mutation path while `shouldSync` returned true. It
	// gates the "filter flipped true → false" eviction: we drop a stale Y.Map
	// entry only when this instance authored it. Without this split, a remote-
	// origin shape that fails a newly-tightened `shouldSync` would be deleted
	// from the shared doc by us — turning a foreign-but-mirrored update into
	// a destructive write.
	//
	// When no filter is set, both sets are `null` and the gates are disabled.
	const observedIds: Set<string> | null = shouldSync ? new Set<string>() : null;
	const locallyAuthoredIds: Set<string> | null = shouldSync ? new Set<string>() : null;
	if (observedIds) {
		// Seed from any keys already in the Y.Doc (e.g. a doc loaded from IndexedDB
		// before this sync handle attached). We don't mark these as locally authored
		// — we have no way to know who wrote them.
		for (const id of shapesMap.keys()) {
			observedIds.add(id);
		}
	}

	let destroyed = false;
	let isSyncing = false;
	let attempt = 0;
	let currentState: ProviderState | null = null;
	let lastCloseCode: number | undefined;
	let lastCloseReason: string | undefined;
	// `paused` is set by `disconnect()` and cleared by `resume()` / destroy, so an
	// in-flight `connect()` (mid-`await resolveParams`) bails out instead of
	// creating a socket after a user-initiated disconnect.
	let paused = false;
	// Generation counter to cancel stale async `connect()` runs. Each `connect()`
	// captures its generation and re-checks after every await boundary; any
	// disconnect/destroy increments the counter and invalidates pending runs.
	let connectGeneration = 0;

	// A long-lived Awareness bound to `doc`. Created up-front so `wsProvider.awareness`
	// is always valid (WsProviderHandle consumers, e.g. presence-cursor, destructure
	// it at plugin-creation time). The same instance is passed into every
	// WebsocketProvider so remote awareness updates keep flowing through reconnects.
	const sharedAwareness: Awareness = new Awareness(doc);

	// WsProviderHandle event listener sets — persist across reconnects.
	const statusListeners = new Set<(status: WsConnectionStatus) => void>();
	const broadcastListeners = new Set<(msg: Record<string, unknown>) => void>();

	// Latest socket-level status. Read by the local mutation handler to decide
	// whether a freshly-added shape should be treated as already "confirmed"
	// (the socket is open so y-websocket immediately broadcasts the update) or
	// as "pending" (offline → diverges until a re-sync).
	let currentWsStatus: WsConnectionStatus = "disconnected";

	function notifyStatus(next: WsConnectionStatus): void {
		currentWsStatus = next;
		// "connected" at the transport level only means the socket is open — the
		// first Yjs sync has not necessarily completed. Map to "syncing" until the
		// provider's `sync` event fires; `onSync` will flip the tracker to "synced".
		status.update({
			state:
				next === "connected"
					? "syncing"
					: next === "connecting"
						? "connecting"
						: next === "disconnected"
							? "disconnected"
							: "error",
			error: next === "failed" ? "connection failed" : null,
		});
		for (const listener of statusListeners) {
			listener(next);
		}
	}

	// ── Store ↔ Y.Doc binding ──────────────────────────────────────────────────
	// These observers are set up once; they keep working across provider reconnects
	// because they bind to `doc` / `shapesMap` rather than the provider.

	// Permanent removals (`store.removeShapePermanently`) are shared through their own
	// Y.Map. Bound before the shapes observer and the initial load, so a recorded id
	// never reaches the store.
	const unbindPermanentRemovals = bindPermanentRemovals(store, doc, { shapesMapKey });

	const unsubMutation = store.onMutation((event) => {
		if (isSyncing || destroyed) return;

		const payload = event.payload as { id: string } | undefined;
		if (!payload?.id) return;

		// Batch the divergence note + the shapeCount/lastSyncedAt update so
		// subscribers see exactly one snapshot change per local mutation.
		status.batch(() => {
			// Whether this changed which keys the Y.Map holds (its `size` walks every
			// entry, so the count is read only then — not on every drag-frame update).
			let countChanged = false;
			isSyncing = true;
			try {
				switch (event.type) {
					case "shape:added":
					case "shape:updated": {
						const shape = store.getShape(payload.id);
						if (!shape) break;
						if (shouldSync && !shouldSync(shape)) {
							// The host has opted this shape out of sync. We only
							// evict the Y.Map entry when this sync instance had
							// authored it locally (filter previously returned
							// true and we wrote it). For a remote-origin shape
							// that fails a newly-tightened filter, we must NOT
							// delete from the shared doc — that would turn a
							// foreign-but-mirrored update into a destructive
							// write that hits every other client.
							if (locallyAuthoredIds?.has(payload.id)) {
								countChanged = true;
								shapesMap.delete(payload.id);
								locallyAuthoredIds.delete(payload.id);
								observedIds?.delete(payload.id);
								status.noteShapeRemoved(payload.id);
							}
							break;
						}
						const isNew = !shapesMap.has(payload.id);
						shapesMap.set(payload.id, toPlainObject(shape));
						observedIds?.add(payload.id);
						locallyAuthoredIds?.add(payload.id);
						if (isNew) {
							countChanged = true;
							// "New entry in the Y.Map" — covers both genuine
							// `shape:added` events and the false→true filter flip
							// case where a `shape:updated` is the first write the
							// host has authorized. Without this, the divergence
							// tracker wouldn't know about ids whose first sync
							// arrived via an update event.
							const isOnline = currentWsStatus === "connected";
							status.noteShapeAdded(payload.id, isOnline ? "remote" : "local");
						}
						break;
					}
					case "shape:removed": {
						// `bindPermanentRemovals` deletes permanent removals from the
						// shared doc with its own origin; deleting here too would give a
						// host's Yjs UndoManager an undo step that does nothing.
						if (event.payload.permanent) break;
						// With a filter in play, only forward removals for shapes
						// actually present in the Y.Map. Without this guard, a host
						// bridging in foreign shapes (and removing them locally
						// before they ever reached the shared doc) would scribble
						// unrelated deletes into the shared doc.
						if (observedIds && !observedIds.has(payload.id)) break;
						countChanged = true;
						shapesMap.delete(payload.id);
						observedIds?.delete(payload.id);
						locallyAuthoredIds?.delete(payload.id);
						status.noteShapeRemoved(payload.id);
						break;
					}
				}
			} finally {
				isSyncing = false;
			}

			// Keep the status snapshot in sync with the authoritative Y.Map size so
			// consumers (DebugHUD etc.) see up-to-date counts after local edits too.
			status.update(
				countChanged
					? { shapeCount: shapesMap.size, lastSyncedAt: Date.now() }
					: { lastSyncedAt: Date.now() },
			);
		});
		resetIdleTimer();
	});

	const shapesObserver = (events: Y.YMapEvent<Record<string, unknown>>): void => {
		if (isSyncing || destroyed) return;

		// `transaction.local === true` means this Y.Doc edit originated from
		// our own client — the store mutation handler above has already noted
		// the addition (as "remote" if the socket was open, "local" otherwise).
		// `false` means the change came from the server / another peer, so it
		// must be marked as confirmed here when we forward it to the store.
		const isLocalTxn = events.transaction.local;

		// Batch all per-key notes plus the trailing `update(...)` so we fire
		// exactly one notification per Yjs transaction.
		status.batch(() => {
			// Only added / deleted keys change the count (`size` walks every entry).
			let countChanged = false;
			isSyncing = true;
			try {
				applyExternal(store, () => {
					for (const [key, change] of events.changes.keys) {
						if (change.action !== "update") countChanged = true;
						switch (change.action) {
							case "add":
							case "update": {
								const value = shapesMap.get(key);
								if (value) {
									const shape = value as unknown as ShapeData;
									const existing = store.getShape(key);
									if (existing) {
										store.updateShape(key, toReplacingUpdates(existing, shape));
									} else {
										store.addShape(shape);
										if (!isLocalTxn) {
											// Remote add → confirmed by server.
											status.noteShapeAdded(key, "remote");
										}
									}
									// Note: only `observedIds` is updated here, not
									// `locallyAuthoredIds`. Remote-origin keys must
									// remain eligible for `shapesMap.delete` on a
									// later local removal, but they were NOT authored
									// locally — so a later `shouldSync` flip to false
									// must not let us evict them from the shared doc.
									observedIds?.add(key);
								}
								break;
							}
							case "delete": {
								if (store.getShape(key)) {
									store.deleteShape(key);
								}
								observedIds?.delete(key);
								locallyAuthoredIds?.delete(key);
								status.noteShapeRemoved(key);
								break;
							}
						}
					}
				});
			} finally {
				isSyncing = false;
			}

			status.update(
				countChanged
					? { shapeCount: shapesMap.size, lastSyncedAt: Date.now() }
					: { lastSyncedAt: Date.now() },
			);
		});
	};

	shapesMap.observe(shapesObserver);

	// ── Initial load: existing Y.Doc → store (pre-connection, e.g. from a persisted doc) ──
	function applyInitialLoad(): void {
		if (shapesMap.size === 0) return;
		const idsNeedingZIndex: string[] = [];
		const loadedIds: string[] = [];
		isSyncing = true;
		try {
			applyExternal(store, () => {
				for (const [id, value] of shapesMap.entries()) {
					const shape = value as unknown as ShapeData;
					if (!store.getShape(id)) {
						store.addShape(shape);
					}
					// Track legacy shapes that were persisted before z-order was introduced.
					if (typeof shape.zIndex !== "string") {
						idsNeedingZIndex.push(id);
					}
					loadedIds.push(id);
				}
			});
		} finally {
			isSyncing = false;
		}

		// Pre-connection load (typically from IndexedDB). These haven't been
		// confirmed by the current server session yet — they'll be promoted to
		// "confirmed" by `setConfirmedFromServer` when the first sync event
		// fires. Use the bulk API so initial-load shapes don't trigger O(n²)
		// recompute cycles.
		if (loadedIds.length > 0) {
			status.noteShapesLoaded(loadedIds, "local");
		}

		// Backfill zIndex into Y.Map for any shape that got an auto-assigned one,
		// so other clients observe the same stable z-order on subsequent loads.
		if (idsNeedingZIndex.length > 0) {
			doc.transact(() => {
				for (const id of idsNeedingZIndex) {
					const current = store.getShape(id);
					if (current) shapesMap.set(id, toPlainObject(current));
				}
			});
		}
		// `noteShapesLoaded(...)` above already recomputed `shapeCount` and
		// notified once for the batch, so no follow-up `update({ shapeCount })`
		// is needed here.
	}

	applyInitialLoad();

	// ── Idle timer ─────────────────────────────────────────────────────────────

	let idleTimer: ReturnType<typeof setTimeout> | null = null;

	function clearIdleTimer(): void {
		if (idleTimer) {
			clearTimeout(idleTimer);
			idleTimer = null;
		}
	}

	function resetIdleTimer(): void {
		if (idleTimeoutMs <= 0 || destroyed) return;
		clearIdleTimer();
		idleTimer = setTimeout(() => {
			disconnect({ reason: "idle" });
		}, idleTimeoutMs);
	}

	// ── Provider lifecycle ─────────────────────────────────────────────────────

	let whenSyncedResolve: (() => void) | null = null;
	const whenSynced = new Promise<void>((resolve) => {
		whenSyncedResolve = resolve;
	});
	let firstSyncSettled = false;

	function settleFirstSync(): void {
		if (firstSyncSettled) return;
		firstSyncSettled = true;
		whenSyncedResolve?.();
	}

	async function connect(): Promise<void> {
		if (destroyed || paused || currentState) return;
		const myGeneration = ++connectGeneration;

		status.update({ state: "connecting" });

		let connParams: Record<string, string> = {};
		if (resolveParams) {
			try {
				const ctx: ResolveParamsContext = {
					attempt,
					previousCloseCode: lastCloseCode,
					previousCloseReason: lastCloseReason,
				};
				const resolved = await resolveParams(ctx);
				// After await: bail out if disconnect/destroy happened or a newer
				// connect() superseded this run.
				if (destroyed || paused || myGeneration !== connectGeneration) return;
				connParams = resolved.params ?? {};
			} catch (err) {
				if (destroyed || paused || myGeneration !== connectGeneration) return;
				status.update({
					state: "error",
					error: err instanceof Error ? err.message : String(err),
				});
				// Unblock `whenSynced` so plugin setup can proceed — consumers should
				// inspect `status.getSnapshot()` to detect the persistent failure state.
				settleFirstSync();
				scheduleReconnect();
				return;
			}
		}

		if (destroyed || paused || myGeneration !== connectGeneration) return;

		const provider = new WebsocketProvider(url, roomName, doc, {
			connect: true,
			params: connParams,
			awareness: sharedAwareness,
			WebSocketPolyfill: WebSocketPolyfill as typeof WebSocket | undefined,
			resyncInterval: 0,
		});

		const onStatus = (event: { status: "connecting" | "connected" | "disconnected" }): void => {
			if (event.status === "connected") {
				attempt = 0;
				lastCloseCode = undefined;
				lastCloseReason = undefined;
				notifyStatus("connected");
				resetIdleTimer();
			} else if (event.status === "connecting") {
				notifyStatus("connecting");
			} else {
				notifyStatus("disconnected");
			}
		};

		const onSync = (isSynced: boolean): void => {
			if (isSynced) {
				// At this moment `shapesMap` reflects the merged server state
				// (server's view ∪ what we uploaded). Treat every key here as
				// confirmed. Anything added afterward without a subsequent
				// sync event will diverge.
				status.setConfirmedFromServer(shapesMap.keys());
				status.update({
					state: "synced",
					shapeCount: shapesMap.size,
					lastSyncedAt: Date.now(),
				});
				settleFirstSync();
			}
		};

		const onConnectionClose = (event: CloseEvent | null): void => {
			const code = event?.code ?? 0;
			const reason = event?.reason ?? "";
			lastCloseCode = code;
			lastCloseReason = reason;

			const decision = onCloseCode?.(code, reason);
			if (decision === "stop") {
				tearDownProvider();
				notifyStatus("disconnected");
				settleFirstSync();
				return;
			}
			// "retry" or undefined → fall through to reconnect
			tearDownProvider();
			if (decision === "retry") {
				// Explicit retry reconnects immediately, so reset the backoff counter
				// (this also resets `ctx.attempt` — see ResolveParamsContext.attempt docstring).
				attempt = 0;
				void connect();
			} else {
				scheduleReconnect();
			}
		};

		const onConnectionError = (): void => {
			// y-websocket emits connection-error before close; we rely on close for reconnect.
		};

		provider.on("status", onStatus);
		provider.on("sync", onSync);
		provider.on("connection-close", onConnectionClose);
		provider.on("connection-error", onConnectionError);

		currentState = {
			provider,
			unbind: () => {
				provider.off("status", onStatus);
				provider.off("sync", onSync);
				provider.off("connection-close", onConnectionClose);
				provider.off("connection-error", onConnectionError);
			},
		};
	}

	function tearDownProvider(): void {
		if (!currentState) return;
		currentState.unbind();
		try {
			currentState.provider.disconnect();
		} catch {
			// ignore
		}
		try {
			// `destroy` cleans up the socket but keeps the awareness instance that we've
			// captured. We reattach to a fresh one on reconnect via `sharedAwareness`.
			currentState.provider.destroy();
		} catch {
			// ignore
		}
		currentState = null;
	}

	let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

	function scheduleReconnect(): void {
		if (destroyed) return;
		if (reconnectTimer) return;
		attempt += 1;
		// Exponential backoff with jitter, cap 30s
		const base = Math.min(1000 * 2 ** Math.min(attempt, 6), 30000);
		const delay = base + Math.random() * 1000;
		reconnectTimer = setTimeout(() => {
			reconnectTimer = null;
			void connect();
		}, delay);
	}

	function disconnect(_opts?: { reason?: "manual" | "idle" }): void {
		// Pause + bump generation so any in-flight `connect()` (e.g. mid-await
		// on resolveParams) aborts before it can create a provider.
		paused = true;
		connectGeneration += 1;
		if (reconnectTimer) {
			clearTimeout(reconnectTimer);
			reconnectTimer = null;
		}
		clearIdleTimer();
		tearDownProvider();
		notifyStatus("disconnected");
	}

	function resume(): void {
		if (destroyed) return;
		// Clear pause and any pending backoff so we don't get overlapping connects.
		paused = false;
		if (reconnectTimer) {
			clearTimeout(reconnectTimer);
			reconnectTimer = null;
		}
		resetIdleTimer();
		if (currentState) return;
		attempt = 0;
		void connect();
	}

	// ── WsProviderHandle adapter ───────────────────────────────────────────────

	const wsProvider: WsProviderHandle = {
		get connected() {
			return Boolean(currentState && (currentState.provider.wsconnected ?? false));
		},
		// Always bound to `doc` and reused across every WebsocketProvider — consumers
		// (e.g. presence-cursor) can destructure at plugin-creation time without races.
		awareness: sharedAwareness,
		broadcast(_msg: Record<string, unknown>): void {
			// y-websocket has no broadcast channel separate from Y.Doc updates; no-op.
		},
		onBroadcast(handler: (msg: Record<string, unknown>) => void): () => void {
			broadcastListeners.add(handler);
			return () => broadcastListeners.delete(handler);
		},
		onStatusChange(handler: (status: WsConnectionStatus) => void): () => void {
			statusListeners.add(handler);
			// Fire current state immediately for parity with createWsProvider behavior.
			// Use the status tracker so pre-provider connection attempts (e.g. while
			// awaiting `resolveParams`) correctly report `"connecting"` instead of
			// `"disconnected"`.
			const snapshot = status.getSnapshot().state;
			const initial: WsConnectionStatus =
				snapshot === "synced"
					? "connected"
					: snapshot === "connecting" || snapshot === "syncing"
						? "connecting"
						: snapshot === "error"
							? "failed"
							: "disconnected";
			handler(initial);
			return () => statusListeners.delete(handler);
		},
		requestPartition(_names: string[]): void {
			// y-websocket has no partition concept; no-op.
		},
		onPartitionMeta(_handler: (meta: unknown) => void): () => void {
			return () => {
				// no-op
			};
		},
		destroy(): void {
			destroy();
		},
	} as WsProviderHandle;

	function destroy(): void {
		if (destroyed) return;
		destroyed = true;
		// Invalidate any in-flight `connect()` awaiting `resolveParams`.
		connectGeneration += 1;
		if (reconnectTimer) {
			clearTimeout(reconnectTimer);
			reconnectTimer = null;
		}
		clearIdleTimer();
		tearDownProvider();
		shapesMap.unobserve(shapesObserver);
		unsubMutation();
		unbindPermanentRemovals();
		statusListeners.clear();
		broadcastListeners.clear();
		sharedAwareness.destroy();
		if (ownsDoc) {
			doc.destroy();
		}
		settleFirstSync();
	}

	if (autoConnect) {
		void connect();
	}

	return {
		doc,
		status,
		whenSynced,
		wsProvider,
		disconnect: () => disconnect({ reason: "manual" }),
		resume,
		destroy,
	};
}

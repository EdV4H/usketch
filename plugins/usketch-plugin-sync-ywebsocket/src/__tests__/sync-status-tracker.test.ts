import { describe, expect, it } from "vitest";
import { SyncStatusTracker } from "../sync-status-tracker.js";

describe("SyncStatusTracker — divergence tracking", () => {
	it("starts with empty unconfirmedShapeIds", () => {
		const t = new SyncStatusTracker();
		expect(t.getSnapshot().unconfirmedShapeIds).toEqual([]);
	});

	it("treats locally-added shapes as unconfirmed until a server sync", () => {
		const t = new SyncStatusTracker();
		t.noteShapeAdded("a", "local");
		t.noteShapeAdded("b", "local");
		expect(t.getSnapshot().unconfirmedShapeIds).toEqual(["a", "b"]);
	});

	it("treats remote-added shapes as already confirmed", () => {
		const t = new SyncStatusTracker();
		t.noteShapeAdded("a", "remote");
		expect(t.getSnapshot().unconfirmedShapeIds).toEqual([]);
	});

	it("setConfirmedFromServer promotes all current shapes to confirmed", () => {
		const t = new SyncStatusTracker();
		t.noteShapeAdded("a", "local");
		t.noteShapeAdded("b", "local");
		expect(t.getSnapshot().unconfirmedShapeIds).toHaveLength(2);

		// Sync with server: server's view contains both shapes.
		t.setConfirmedFromServer(["a", "b"]);
		expect(t.getSnapshot().unconfirmedShapeIds).toEqual([]);

		// New local add after sync diverges again until next sync.
		t.noteShapeAdded("c", "local");
		expect(t.getSnapshot().unconfirmedShapeIds).toEqual(["c"]);
	});

	it("setConfirmedFromServer with subset leaves extras unconfirmed", () => {
		// This is the "phantom shape" scenario: client has shapes the server
		// has never seen (or the server cleared them). After sync, the server's
		// view (`["a"]`) does NOT include "ghost" — so "ghost" is flagged.
		const t = new SyncStatusTracker();
		t.noteShapeAdded("a", "local");
		t.noteShapeAdded("ghost", "local");
		t.setConfirmedFromServer(["a"]);
		expect(t.getSnapshot().unconfirmedShapeIds).toEqual(["ghost"]);
	});

	it("noteShapeRemoved drops the id from both maps", () => {
		const t = new SyncStatusTracker();
		t.noteShapeAdded("a", "local");
		t.noteShapeRemoved("a");
		expect(t.getSnapshot().unconfirmedShapeIds).toEqual([]);
		expect(t.getSnapshot().shapeCount).toBe(0);
	});

	it("notifies subscribers on each mutation", () => {
		const t = new SyncStatusTracker();
		let calls = 0;
		const unsubscribe = t.subscribe(() => {
			calls++;
		});
		t.noteShapeAdded("a", "local");
		t.noteShapeAdded("b", "remote");
		t.setConfirmedFromServer(["a", "b"]);
		t.noteShapeRemoved("a");
		expect(calls).toBeGreaterThanOrEqual(4);
		unsubscribe();
	});

	it("update() (legacy state-only mutator) leaves unconfirmedShapeIds untouched", () => {
		const t = new SyncStatusTracker();
		t.noteShapeAdded("a", "local");
		t.update({ state: "synced", lastSyncedAt: 123 });
		const snap = t.getSnapshot();
		expect(snap.state).toBe("synced");
		expect(snap.lastSyncedAt).toBe(123);
		expect(snap.unconfirmedShapeIds).toEqual(["a"]);
	});

	it("noteShapesLoaded ingests bulk IDs and notifies subscribers exactly once", () => {
		const t = new SyncStatusTracker();
		let calls = 0;
		t.subscribe(() => {
			calls++;
		});
		t.noteShapesLoaded(["a", "b", "c"], "local");
		expect(t.getSnapshot().unconfirmedShapeIds).toEqual(["a", "b", "c"]);
		expect(t.getSnapshot().shapeCount).toBe(3);
		// Single notification for the whole batch (vs 3 if we'd looped over
		// `noteShapeAdded`).
		expect(calls).toBe(1);
	});

	it("noteShapesLoaded with 'remote' source pre-confirms every id", () => {
		const t = new SyncStatusTracker();
		t.noteShapesLoaded(["a", "b"], "remote");
		expect(t.getSnapshot().unconfirmedShapeIds).toEqual([]);
	});

	it("firstServerSyncAt stays null until the first server sync", () => {
		const t = new SyncStatusTracker();
		t.noteShapeAdded("a", "local");
		t.update({ state: "synced", lastSyncedAt: 100 });
		// Local mutations bump `lastSyncedAt` but not `firstServerSyncAt`.
		expect(t.getSnapshot().firstServerSyncAt).toBeNull();

		t.setConfirmedFromServer(["a"]);
		const after = t.getSnapshot();
		expect(after.firstServerSyncAt).not.toBeNull();
		expect(typeof after.firstServerSyncAt).toBe("number");
	});

	it("firstServerSyncAt is stamped only on the first sync, never reset", () => {
		const t = new SyncStatusTracker();
		t.setConfirmedFromServer(["a"]);
		const first = t.getSnapshot().firstServerSyncAt;
		expect(first).not.toBeNull();

		// A subsequent sync (e.g. after a reconnection) should NOT overwrite
		// the original timestamp — consumers rely on it being monotonic.
		t.setConfirmedFromServer(["a", "b"]);
		expect(t.getSnapshot().firstServerSyncAt).toBe(first);
	});

	it("batch() coalesces multiple mutations into a single notification", () => {
		const t = new SyncStatusTracker();
		let calls = 0;
		t.subscribe(() => {
			calls++;
		});

		t.batch(() => {
			t.noteShapeAdded("a", "local");
			t.noteShapeAdded("b", "local");
			t.update({ state: "synced", lastSyncedAt: 1 });
			t.update({ shapeCount: 999 }); // shapeCount is recomputed below — last write wins via recompute
		});

		// Inside batch we made 4 mutator calls, but listeners hear about it once.
		expect(calls).toBe(1);
		// Final snapshot reflects all changes.
		const snap = t.getSnapshot();
		expect(snap.unconfirmedShapeIds).toEqual(["a", "b"]);
		expect(snap.state).toBe("synced");
		expect(snap.lastSyncedAt).toBe(1);
	});

	it("batch() with no mutations doesn't notify", () => {
		const t = new SyncStatusTracker();
		let calls = 0;
		t.subscribe(() => {
			calls++;
		});
		t.batch(() => {
			// no-op
		});
		expect(calls).toBe(0);
	});

	it("markFirstServerSyncObserved() stamps timestamp without touching confirmed set", () => {
		const t = new SyncStatusTracker();
		t.noteShapeAdded("ghost", "local"); // local-only, server doesn't know
		expect(t.getSnapshot().unconfirmedShapeIds).toEqual(["ghost"]);
		expect(t.getSnapshot().firstServerSyncAt).toBeNull();

		t.markFirstServerSyncObserved();
		// Stamped, but ghost is still unconfirmed (we never confirmed it).
		const snap = t.getSnapshot();
		expect(snap.firstServerSyncAt).not.toBeNull();
		expect(snap.unconfirmedShapeIds).toEqual(["ghost"]);
	});

	it("markFirstServerSyncObserved() is idempotent — only stamps once", () => {
		const t = new SyncStatusTracker();
		t.markFirstServerSyncObserved();
		const first = t.getSnapshot().firstServerSyncAt;
		expect(first).not.toBeNull();
		t.markFirstServerSyncObserved();
		expect(t.getSnapshot().firstServerSyncAt).toBe(first);
	});

	it("nested batch() defers notification to the outermost close", () => {
		const t = new SyncStatusTracker();
		let calls = 0;
		t.subscribe(() => {
			calls++;
		});
		t.batch(() => {
			t.noteShapeAdded("a", "local");
			t.batch(() => {
				t.noteShapeAdded("b", "local");
			});
			// inner batch closed but outer is still open, so still 0 notifications
			expect(calls).toBe(0);
		});
		// outermost close: exactly one notification
		expect(calls).toBe(1);
	});
	it("keeps unconfirmed ids in first-noted order through confirms, removals and re-adds", () => {
		const t = new SyncStatusTracker();
		t.noteShapesLoaded(["a", "b", "c"], "local");
		t.noteShapeAdded("d", "local");
		t.noteShapeAdded("b", "remote");
		expect(t.getSnapshot().unconfirmedShapeIds).toEqual(["a", "c", "d"]);
		// A server sync that confirms only "c" makes "b" unconfirmed again, in its old place.
		t.setConfirmedFromServer(["c"]);
		expect(t.getSnapshot().unconfirmedShapeIds).toEqual(["a", "b", "d"]);
		// Re-noting a known id locally doesn't move it; a removed id comes back last.
		t.noteShapeAdded("a", "local");
		t.noteShapeRemoved("b");
		t.noteShapeAdded("b", "local");
		expect(t.getSnapshot().unconfirmedShapeIds).toEqual(["a", "d", "b"]);
		expect(t.getSnapshot().shapeCount).toBe(4);
	});

	it("returns the same snapshot until something changes", () => {
		const t = new SyncStatusTracker();
		t.batch(() => {
			for (let i = 0; i < 100; i++) t.noteShapeAdded(`s${i}`, i % 2 ? "remote" : "local");
		});
		const snap = t.getSnapshot();
		expect(snap.unconfirmedShapeIds).toHaveLength(50);
		expect(t.getSnapshot()).toBe(snap);
		t.noteShapeAdded("s0", "remote");
		expect(t.getSnapshot()).not.toBe(snap);
		expect(t.getSnapshot().unconfirmedShapeIds).toHaveLength(49);
	});
});

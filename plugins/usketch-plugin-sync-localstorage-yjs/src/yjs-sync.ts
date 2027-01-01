import { applyExternal, type BoardStore, type ShapeData } from "@edv4h/usketch-shared";
import { bindPermanentRemovals } from "@edv4h/usketch-sync";
import { IndexeddbPersistence } from "y-indexeddb";
import * as Y from "yjs";
import { SyncStatusTracker } from "./sync-status-tracker.js";

export interface YjsSyncHandle {
	doc: Y.Doc;
	status: SyncStatusTracker;
	whenSynced: Promise<void>;
	/** Load an additional partition's Y.Map and sync its shapes to the store */
	loadPartition(partitionName: string): void;
	/** Unload a partition's shapes from the store (remove observer, delete shapes from store) */
	unloadPartition(partitionName: string): void;
	/** Get the list of currently loaded partition names */
	getLoadedPartitions(): string[];
	destroy(): void;
}

export interface CreateYjsSyncOptions {
	/** IndexedDB のドキュメント名。省略時は "usketch-default"。 */
	docName?: string;
	/**
	 * 永続化を後付けする既存 Y.Doc。指定時はこの doc に IndexeddbPersistence を張り、
	 * 内部で新規 doc を作らない（ネットワーク provider と同一 doc を共有できる）。
	 * この doc はホスト所有とみなし、`destroy()` では破棄しない。
	 */
	doc?: Y.Doc;
	/**
	 * IndexedDB に保存するか（既定 true）。false にすると保存はホストに任せ、doc に今ある
	 * シェイプをすぐ store に読み込む（`whenSynced` もすぐ解決する）。ボード単位で保存を
	 * 張った doc（ページ doc など）を、ページを開くたびに作る store に紐づけるときに使う。
	 */
	persist?: boolean;
}

/** {@link persistDocToIndexedDb} の戻り値。 */
export interface IndexedDbPersistenceHandle {
	/** 保存済みの中身を doc に読み込み終えたら解決する。 */
	whenSynced: Promise<void>;
	destroy(): void;
}

/** Y.Doc を IndexedDB（`docName`）に保存する。store とは紐づけない。 */
export function persistDocToIndexedDb(docName: string, doc: Y.Doc): IndexedDbPersistenceHandle {
	const provider = new IndexeddbPersistence(docName, doc);
	return {
		whenSynced: new Promise<void>((resolve) => provider.once("synced", () => resolve())),
		destroy: () => {
			provider.destroy();
		},
	};
}

const DEFAULT_DOC_NAME = "usketch-default";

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

export function createYjsSync(
	store: BoardStore,
	docNameOrOptions?: string | CreateYjsSyncOptions,
): YjsSyncHandle {
	const options: CreateYjsSyncOptions =
		typeof docNameOrOptions === "string" ? { docName: docNameOrOptions } : (docNameOrOptions ?? {});
	const docName = options.docName ?? DEFAULT_DOC_NAME;

	// 外部 doc が渡されればそれを使い、破棄はホストに委ねる（ownsDoc=false）。
	const externalDoc = options.doc;
	const ownsDoc = externalDoc === undefined;
	const doc = externalDoc ?? new Y.Doc();
	const idbProvider = options.persist === false ? null : new IndexeddbPersistence(docName, doc);
	const shapesMap = doc.getMap<Record<string, unknown>>("shapes");
	const status = new SyncStatusTracker();

	let isSyncing = false;
	let destroyed = false;

	// 永久削除の記録を Y.Doc で共有する。observer と最初の読み込みより前に張り、記録済みの図形を
	// 一度も store に入れない。
	const unbindPermanentRemovals = bindPermanentRemovals(store, doc, { shapesMapKey: "shapes" });

	// Store → Yjs: listen to store mutations and push to Y.Map
	const unsubMutation = store.onMutation((event) => {
		if (isSyncing || destroyed) return;

		const payload = event.payload as { id: string } | undefined;
		if (!payload?.id) return;

		// Y.Map の `size` は全エントリを数え直す（O(n)）。ドラッグ中はフレームごと・動かす Shape ごとに
		// shape:updated が来るので、数が変わりうるときだけ読む。
		let countMayChange = event.type !== "shape:updated";
		isSyncing = true;
		try {
			switch (event.type) {
				case "shape:added":
				case "shape:updated": {
					const shape = store.getShape(payload.id);
					if (shape) {
						if (!shapesMap.has(payload.id)) countMayChange = true;
						shapesMap.set(payload.id, toPlainObject(shape));
					}
					break;
				}
				case "shape:removed": {
					// 永久削除は bindPermanentRemovals が専用の origin で消す（ここで消すと、Yjs の
					// UndoManager を使うホストで何もしない Undo が 1 回入る）。
					if (event.payload.permanent) break;
					shapesMap.delete(payload.id);
					break;
				}
			}
		} finally {
			isSyncing = false;
		}

		status.update(
			countMayChange
				? { state: "synced", shapeCount: shapesMap.size, lastSyncedAt: Date.now() }
				: { state: "synced", lastSyncedAt: Date.now() },
		);
	});

	// Yjs → Store: observe Y.Map changes (for remote sync + initial load reconciliation)
	const observer = (events: Y.YMapEvent<Record<string, unknown>>, _txn: Y.Transaction) => {
		if (isSyncing || destroyed) return;

		// 上の store 側は shape:updated で数を読み直さないので、外から増減したらここで追う。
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
								}
							}
							break;
						}
						case "delete": {
							if (store.getShape(key)) {
								store.deleteShape(key);
							}
							break;
						}
					}
				}
			});
		} finally {
			isSyncing = false;
		}
		if (countChanged) status.update({ shapeCount: shapesMap.size });
	};

	shapesMap.observe(observer);

	// doc にあるシェイプを store へ入れる（IndexedDB の読み込み後、または保存しないなら今すぐ）
	function restore() {
		isSyncing = true;
		try {
			applyExternal(store, () => {
				const idsNeedingZIndex: string[] = [];
				for (const [id, value] of shapesMap.entries()) {
					const shape = value as unknown as ShapeData;
					if (!store.getShape(id)) {
						store.addShape(shape);
					}
					// Track legacy shapes that were persisted before z-order was introduced.
					if (typeof shape.zIndex !== "string") {
						idsNeedingZIndex.push(id);
					}
				}

				// Backfill zIndex for legacy shapes: addShape auto-assigned one, so push
				// the new value back to Y.Map so we don't re-randomize on every load.
				if (idsNeedingZIndex.length > 0) {
					doc.transact(() => {
						for (const id of idsNeedingZIndex) {
							const current = store.getShape(id);
							if (current) shapesMap.set(id, toPlainObject(current));
						}
					});
				}
			});
		} finally {
			isSyncing = false;
		}

		status.update({
			state: "synced",
			shapeCount: shapesMap.size,
			lastSyncedAt: Date.now(),
		});
	}

	const whenSynced = idbProvider
		? new Promise<void>((resolve) => {
				idbProvider.once("synced", () => {
					if (!destroyed) restore();
					resolve();
				});
			})
		: Promise.resolve(restore());

	// ── Partition support ──
	// Track additional Y.Maps and their observers for on-demand partition loading
	const loadedPartitions = new Map<
		string,
		{
			map: Y.Map<Record<string, unknown>>;
			unobserve: () => void;
			shapeIds: Set<string>;
		}
	>();

	function loadPartition(partitionName: string) {
		if (destroyed || loadedPartitions.has(partitionName)) return;

		const partMap = doc.getMap<Record<string, unknown>>(partitionName);
		const partShapeIds = new Set<string>();

		// Sync existing entries to store
		isSyncing = true;
		try {
			applyExternal(store, () => {
				for (const [id, value] of partMap.entries()) {
					const shape = value as unknown as ShapeData;
					partShapeIds.add(id);
					if (!store.getShape(id)) {
						store.addShape(shape);
					}
				}
			});
		} finally {
			isSyncing = false;
		}

		// Observe future changes
		const partObserver = (events: Y.YMapEvent<Record<string, unknown>>, _txn: Y.Transaction) => {
			if (isSyncing || destroyed) return;
			isSyncing = true;
			try {
				applyExternal(store, () => {
					for (const [key, change] of events.changes.keys) {
						switch (change.action) {
							case "add":
							case "update": {
								const value = partMap.get(key);
								if (value) {
									const shape = value as unknown as ShapeData;
									partShapeIds.add(key);
									const existing = store.getShape(key);
									if (existing) {
										store.updateShape(key, toReplacingUpdates(existing, shape));
									} else {
										store.addShape(shape);
									}
								}
								break;
							}
							case "delete": {
								partShapeIds.delete(key);
								if (store.getShape(key)) {
									store.deleteShape(key);
								}
								break;
							}
						}
					}
				});
			} finally {
				isSyncing = false;
			}
		};

		partMap.observe(partObserver);

		loadedPartitions.set(partitionName, {
			map: partMap,
			unobserve: () => partMap.unobserve(partObserver),
			shapeIds: partShapeIds,
		});
	}

	function unloadPartition(partitionName: string) {
		const entry = loadedPartitions.get(partitionName);
		if (!entry) return;

		entry.unobserve();

		// Remove shapes that belong to this partition from the store
		isSyncing = true;
		try {
			applyExternal(store, () => {
				for (const id of entry.shapeIds) {
					if (store.getShape(id)) {
						store.deleteShape(id);
					}
				}
			});
		} finally {
			isSyncing = false;
		}

		loadedPartitions.delete(partitionName);
	}

	function getLoadedPartitions(): string[] {
		return Array.from(loadedPartitions.keys());
	}

	function destroy() {
		if (destroyed) return;
		destroyed = true;
		unsubMutation();
		unbindPermanentRemovals();
		shapesMap.unobserve(observer);
		// Clean up partition observers
		for (const [, entry] of loadedPartitions) {
			entry.unobserve();
		}
		loadedPartitions.clear();
		// 外部提供の doc はホスト所有なので破棄しない（IndexedDB provider のみ破棄）。
		if (ownsDoc) {
			doc.destroy();
		}
		idbProvider?.destroy();
	}

	return { doc, status, whenSynced, loadPartition, unloadPartition, getLoadedPartitions, destroy };
}

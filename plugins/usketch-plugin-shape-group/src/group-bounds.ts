import type { BoardStore, ShapeData } from "@edv4h/usketch-shared";
import { safeRotation } from "@edv4h/usketch-shared";
import { computeGroupBounds, getChildShapes } from "@edv4h/usketch-store";

/**
 * Keep every group hugging its children: when a child of a group is updated,
 * recompute the group's bounds and write them if they moved (by 0.1 or more,
 * so an unchanged group isn't re-rendered).
 *
 * Children are read through a parentId → child ids index, not a scan of the
 * whole board per update: dragging a group updates each of its children every
 * frame, so the scan made a frame O(children × shapes). The index is dropped
 * when anything can change who is whose child (a shape added or removed, or an
 * update that changes `parentId`) and rebuilt on the next lookup.
 */
export function bindGroupBounds(store: BoardStore): () => void {
	let childIds: Map<string, string[]> | null = null;

	const buildIndex = (): Map<string, string[]> => {
		const index = new Map<string, string[]>();
		for (const shape of store.getShapes().values()) {
			if (typeof shape.parentId !== "string") continue;
			const ids = index.get(shape.parentId);
			if (ids) ids.push(shape.id);
			else index.set(shape.parentId, [shape.id]);
		}
		return index;
	};

	const childrenOf = (groupId: string): ShapeData[] => {
		childIds ??= buildIndex();
		const children: ShapeData[] = [];
		for (const id of childIds.get(groupId) ?? []) {
			const child = store.getShape(id);
			if (child?.parentId !== groupId) {
				// Out of date (a change we weren't told about): scan this once.
				childIds = null;
				return getChildShapes(store, groupId);
			}
			children.push(child);
		}
		return children;
	};

	return store.onMutation((event) => {
		if (event.type === "shape:added" || event.type === "shape:removed") {
			childIds = null;
			return;
		}
		if (event.type !== "shape:updated") return;
		const { id, before, after } = event.payload;
		if (before.parentId !== after.parentId) childIds = null;

		const shape = store.getShape(id);
		if (!shape || typeof shape.parentId !== "string") return;

		const parent = store.getShape(shape.parentId);
		if (parent?.type !== "group") return;

		const children = childrenOf(parent.id);
		if (children.length === 0) return;
		// In the group's own frame, so a rotated group keeps hugging its children.
		const bounds = computeGroupBounds(children, safeRotation(parent.rotation));

		if (
			Math.abs(parent.x - bounds.x) < 0.1 &&
			Math.abs(parent.y - bounds.y) < 0.1 &&
			Math.abs(parent.width - bounds.width) < 0.1 &&
			Math.abs(parent.height - bounds.height) < 0.1
		) {
			return;
		}

		store.updateShape(parent.id, {
			x: bounds.x,
			y: bounds.y,
			width: bounds.width,
			height: bounds.height,
		});
	});
}

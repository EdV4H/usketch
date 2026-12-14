import type { ShapeData, ToolContext } from "@edv4h/usketch-shared";
import { isAttachableFollow, isShapeContainer } from "@edv4h/usketch-shared";

export interface CollectDescendantsOptions {
	/**
	 * Decide whether a shape's children should be collected (and thus follow on
	 * move). Defaults to the container check (any shape whose registered
	 * definition marks it as a container — see {@link isShapeContainer}). Pass a
	 * custom predicate to also follow children of ordinary (non-container)
	 * parents.
	 *
	 * Note: independently of this predicate, any child whose own definition
	 * declares `attachable.follow` (see {@link isAttachableFollow}) always follows
	 * its parent — that is the child-side opt-in for "a sticker attached via
	 * parentId to any shape should move with it", and needs no parent cooperation.
	 */
	followChildrenOf?: (shape: ShapeData) => boolean;
}

/**
 * Cheap check over registered shape *definitions* (bounded by the number of
 * shape types, not the number of shapes on the board): does any type opt in as
 * an attachable-follow child? A `follow` that is a predicate is treated as a
 * possible `true`; only an explicit `follow: false` is ruled out. Lets callers
 * skip a whole-store scan on boards that don't use `attachable`.
 */
function registryDeclaresAttachableFollow(ctx: ToolContext): boolean {
	for (const def of ctx.shapes.getAll().values()) {
		if (def.attachable && def.attachable.follow !== false) return true;
	}
	return false;
}

/**
 * Collect the user-selected shapes plus all descendants of any shape whose
 * children should follow (containers by default). Used by the drag/move
 * helper (`startDragSession`) so a parent moves with its children atomically,
 * and by the rotate sessions so the same shapes turn with it.
 *
 * Returns a Map of `shapeId -> snapshot at session start`. Snapshots are
 * shallow clones so callers can compare against later store state without
 * worrying about aliasing.
 */
export function collectSelectionWithDescendants(
	ctx: ToolContext,
	rootIds: Iterable<string>,
	options: CollectDescendantsOptions = {},
): Map<string, ShapeData> {
	const parentFollows =
		options.followChildrenOf ??
		((shape: ShapeData) => isShapeContainer(ctx.shapes.get(shape.type), shape));
	const childFollows = (shape: ShapeData) => isAttachableFollow(ctx.shapes.get(shape.type), shape);

	// Parents of `attachable.follow` children — so a non-container parent's
	// children are inspected only when at least one of them opts in. Guarded by a
	// cheap registry check (O(registered types), not O(shapes)): if no registered
	// definition declares `attachable.follow`, the whole-store scan is skipped and
	// starting a drag costs exactly what it did before this feature.
	const attachFollowParents = new Set<string>();
	if (registryDeclaresAttachableFollow(ctx)) {
		for (const shape of ctx.store.getShapes().values()) {
			if (shape.parentId && childFollows(shape)) attachFollowParents.add(shape.parentId);
		}
	}

	const result = new Map<string, ShapeData>();
	const queue: string[] = [];

	const enqueueIfDescends = (shape: ShapeData) => {
		// Descend into a shape's children when it is a followed parent (container or
		// custom predicate) or holds at least one attachable-follow child.
		if (parentFollows(shape) || attachFollowParents.has(shape.id)) queue.push(shape.id);
	};

	for (const id of rootIds) {
		const shape = ctx.store.getShape(id);
		if (!shape || result.has(id)) continue;
		result.set(id, { ...shape });
		enqueueIfDescends(shape);
	}

	// parentId -> children, built on the first parent that needs its children. A
	// lookup per parent (`getChildShapes`) scans the whole store each time, so
	// dragging a selection with many containers (e.g. select-all on a board full
	// of frames) cost O(containers × shapes) on pointer down. One pass instead;
	// each list keeps store order, so the result is the same as before.
	let childrenByParent: Map<string, ShapeData[]> | null = null;
	const childrenOf = (parentId: string): readonly ShapeData[] => {
		if (!childrenByParent) {
			childrenByParent = new Map();
			for (const shape of ctx.store.getShapes().values()) {
				if (typeof shape.parentId !== "string") continue;
				const list = childrenByParent.get(shape.parentId);
				if (list) list.push(shape);
				else childrenByParent.set(shape.parentId, [shape]);
			}
		}
		return childrenByParent.get(parentId) ?? [];
	};

	while (queue.length > 0) {
		const parentId = queue.pop();
		if (!parentId) break;
		const parent = ctx.store.getShape(parentId);
		const parentIsFollowed = parent ? parentFollows(parent) : false;
		for (const child of childrenOf(parentId)) {
			if (result.has(child.id)) continue;
			// Include a child when its parent propagates to all children (container),
			// or the child itself opts in via `attachable.follow`.
			if (!parentIsFollowed && !childFollows(child)) continue;
			result.set(child.id, { ...child });
			enqueueIfDescends(child);
		}
	}

	return result;
}

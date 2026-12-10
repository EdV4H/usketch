// The line shape's operations as plain functions on a BoardStore: the HUD
// actions, the end handles and the service (line-service.ts) all call these.
import type { ArrowHead, LineStyle } from "@edv4h/usketch-shape-utils";
import type { BoardStore, Command, Point, ShapeData } from "@edv4h/usketch-shared";
import { createBatchUpdateShapesCommand } from "@edv4h/usketch-store";
import { getLineEnds, type LineEnd, type LineEnds, moveLineEnd } from "./shapes/line.js";
import type { LineShapeData } from "./types.js";

/** Whether `shape` is a basic `line` (with or without arrow heads). */
export function isLineShape(shape: ShapeData | undefined): shape is LineShapeData {
	return shape?.type === "line";
}

/** The selected lines' ids (in selection order). */
export function selectedLineIds(store: BoardStore): string[] {
	return [...store.getSelection()].filter((id) => isLineShape(store.getShape(id)));
}

/**
 * An undoable change of `key` to `value` on the lines among `ids` (others are
 * skipped), or `null` when none would change. Run it with `commands.execute`.
 */
function setLineProp<K extends "arrowHead" | "lineStyle">(
	store: BoardStore,
	ids: Iterable<string>,
	key: K,
	value: LineShapeData[K],
): Command | null {
	const updates: { id: string; from: Partial<ShapeData>; to: Partial<ShapeData> }[] = [];
	for (const id of ids) {
		const shape = store.getShape(id);
		if (!isLineShape(shape) || shape[key] === value) continue;
		updates.push({
			id,
			from: { [key]: shape[key] } as Partial<ShapeData>,
			to: { [key]: value } as Partial<ShapeData>,
		});
	}
	return updates.length > 0 ? createBatchUpdateShapesCommand(store, updates) : null;
}

/** Set the arrow heads of the lines among `ids` (undoable command, or `null`). */
export function setLineArrowHead(
	store: BoardStore,
	ids: Iterable<string>,
	arrowHead: ArrowHead,
): Command | null {
	return setLineProp(store, ids, "arrowHead", arrowHead);
}

/** Set the stroke style of the lines among `ids` (undoable command, or `null`). */
export function setLineStyle(
	store: BoardStore,
	ids: Iterable<string>,
	lineStyle: LineStyle,
): Command | null {
	return setLineProp(store, ids, "lineStyle", lineStyle);
}

/** The ends of line `id` on the board (rotation applied), or `undefined`. */
export function getLineEndsById(store: BoardStore, id: string): LineEnds | undefined {
	const shape = store.getShape(id);
	return isLineShape(shape) ? getLineEnds(shape) : undefined;
}

/**
 * An undoable move of one end of line `id` to `point` (the other end stays),
 * or `null` when there is no such line. `constrain` keeps it at 15° steps.
 */
export function setLineEnd(
	store: BoardStore,
	id: string,
	which: LineEnd,
	point: Point,
	opts: { constrain?: boolean } = {},
): Command | null {
	const shape = store.getShape(id);
	if (!isLineShape(shape)) return null;
	const to = moveLineEnd(shape, which, point, opts);
	return createBatchUpdateShapesCommand(store, [{ id, from: pickKeys(shape, to), to }]);
}

/** `shape`'s current values of the keys in `patch` (the undo side of a change). */
export function pickKeys(shape: ShapeData, patch: Partial<ShapeData>): Partial<ShapeData> {
	const src = shape as unknown as Record<string, unknown>;
	const out: Record<string, unknown> = {};
	for (const key of Object.keys(patch)) out[key] = src[key];
	return out as Partial<ShapeData>;
}

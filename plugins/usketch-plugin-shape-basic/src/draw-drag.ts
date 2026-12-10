import type { Point } from "@edv4h/usketch-shared";
import { getArrowDirection } from "./shapes/arrow.js";
import { constrainLineAngle, lineFromEnds } from "./shapes/line.js";
import type { ArrowShapeData, LineShapeData } from "./types.js";

/**
 * Shape patch while drag-creating a basic shape of `type` from `start` to
 * `point`. A line runs from `start` to `point` in any direction; `constrain`
 * (Shift) keeps it at a multiple of 15°.
 */
export function getDrawDragPatch(
	type: string,
	start: Point,
	point: Point,
	opts: { constrain?: boolean } = {},
): Partial<ArrowShapeData & LineShapeData> {
	if (type === "line") {
		return lineFromEnds(start, opts.constrain ? constrainLineAngle(start, point) : point);
	}
	const patch: Partial<ArrowShapeData> = {
		x: Math.min(start.x, point.x),
		y: Math.min(start.y, point.y),
		width: Math.abs(point.x - start.x),
		height: Math.abs(point.y - start.y),
	};
	if (type === "arrow") patch.direction = getArrowDirection(point.x - start.x, point.y - start.y);
	return patch;
}

/** Whether a drag-created shape is big enough to keep (a line only needs length). */
export function isDrawnShapeKept(type: string, size: { width: number; height: number }): boolean {
	if (type === "line") return Math.hypot(size.width, size.height) > 2;
	return size.width > 2 && size.height > 2;
}

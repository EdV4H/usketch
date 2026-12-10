import type { Point } from "@edv4h/usketch-shared";

/**
 * Which ends of a line get an arrow head: `forward` = the end point,
 * `backward` = the start point. Same values as the connector's `arrowHead`.
 */
export type ArrowHead = "none" | "forward" | "backward" | "both";

/** Stroke style of a line. Arrow heads are always drawn solid. */
export type LineStyle = "solid" | "dashed" | "dotted";

/** Arrow head length at the default stroke width (2). */
const BASE_ARROW_SIZE = 10;

function validWidth(strokeWidth: number): number {
	return Number.isFinite(strokeWidth) && strokeWidth > 0 ? strokeWidth : 2;
}

/**
 * Arrow head length for a stroke width. The default width 2 keeps the
 * classic 10, and a thicker line gets a bigger head.
 */
export function arrowSizeFor(strokeWidth: number): number {
	return Math.max(BASE_ARROW_SIZE, validWidth(strokeWidth) * 5);
}

/**
 * SVG `stroke-dasharray` / `stroke-linecap` for a line style. The pattern scales
 * with the stroke width so a thick line keeps a readable rhythm. Returns no dash
 * for a solid line (and for unknown values); a bad width counts as 2.
 */
export function lineDashProps(
	lineStyle: LineStyle | undefined,
	strokeWidth: number,
): { strokeDasharray?: string; strokeLinecap?: "round" } {
	const w = validWidth(strokeWidth);
	if (lineStyle === "dashed") return { strokeDasharray: `${w * 4} ${w * 3}` };
	// Zero-length dashes with round caps draw dots; the gap keeps them apart.
	if (lineStyle === "dotted") return { strokeDasharray: `0 ${w * 2.5}`, strokeLinecap: "round" };
	return {};
}

/**
 * The triangle of an arrow head whose tip is at `tip`, pointing away from
 * `from` (tip, then the two back corners), `size` long and `0.8 * size` wide.
 * `null` when `tip` and `from` are the same point (no direction).
 */
export function arrowHeadPoints(
	tip: Point,
	from: Point,
	size: number,
): [Point, Point, Point] | null {
	const dx = tip.x - from.x;
	const dy = tip.y - from.y;
	const len = Math.hypot(dx, dy);
	if (len === 0) return null;
	const ux = dx / len;
	const uy = dy / len;
	const px = -uy;
	const py = ux;
	const half = size * 0.4;
	return [
		{ x: tip.x, y: tip.y },
		{ x: tip.x - ux * size + px * half, y: tip.y - uy * size + py * half },
		{ x: tip.x - ux * size - px * half, y: tip.y - uy * size - py * half },
	];
}

/** Whether `arrowHead` draws a head at the end point. */
export function hasEndArrow(arrowHead: ArrowHead | undefined): boolean {
	return arrowHead === "forward" || arrowHead === "both";
}

/** Whether `arrowHead` draws a head at the start point. */
export function hasStartArrow(arrowHead: ArrowHead | undefined): boolean {
	return arrowHead === "backward" || arrowHead === "both";
}

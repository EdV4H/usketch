import {
	type ArrowHead,
	arrowHeadPoints,
	arrowSizeFor,
	hasEndArrow,
	hasStartArrow,
	type LineStyle,
	lineDashProps,
	pointInPolygon,
} from "@edv4h/usketch-shape-utils";
import {
	cssColorToRgbaOrDefault,
	DEFAULT_STYLE,
	type GpuPrimitive,
	type Point,
	rotatePoint,
	type ShapeData,
	safeRotation,
} from "@edv4h/usketch-shared";
import type { LineDirection, LineShapeData } from "../types.js";

export type { ArrowHead, LineDirection, LineStyle };

/** The two ends of a line. */
export interface LineEnds {
	start: Point;
	end: Point;
}

/** Which end of a line. */
export type LineEnd = "start" | "end";

function asLine(data: ShapeData): LineShapeData {
	return data as LineShapeData;
}

function directionOf(data: ShapeData): LineDirection {
	return asLine(data).lineDirection ?? "down-right";
}

/**
 * The ends in the shape's own (unrotated) frame: opposite corners of its box,
 * picked by `lineDirection`. This is what `render` draws (the renderer applies
 * `rotation` around the box center on top).
 */
export function getLineLocalEnds(data: ShapeData): LineEnds {
	const { x, y, width: w, height: h } = data;
	const dir = directionOf(data);
	const goesLeft = dir === "down-left" || dir === "up-left";
	const goesUp = dir === "up-right" || dir === "up-left";
	return {
		start: { x: goesLeft ? x + w : x, y: goesUp ? y + h : y },
		end: { x: goesLeft ? x : x + w, y: goesUp ? y : y + h },
	};
}

/** The ends on the board, with the shape's `rotation` applied. */
export function getLineEnds(data: ShapeData): LineEnds {
	const local = getLineLocalEnds(data);
	const rotation = safeRotation(data.rotation);
	if (rotation === 0) return local;
	const center = { x: data.x + data.width / 2, y: data.y + data.height / 2 };
	const rad = (rotation * Math.PI) / 180;
	return {
		start: rotatePoint(local.start, center, rad),
		end: rotatePoint(local.end, center, rad),
	};
}

/**
 * The box and direction of a line from `start` to `end` (no rotation). A
 * horizontal or vertical line has a zero height or width.
 */
export function lineFromEnds(
	start: Point,
	end: Point,
): Pick<LineShapeData, "x" | "y" | "width" | "height" | "lineDirection"> {
	const left = end.x < start.x;
	const up = end.y < start.y;
	const lineDirection: LineDirection = up
		? left
			? "up-left"
			: "up-right"
		: left
			? "down-left"
			: "down-right";
	return {
		x: Math.min(start.x, end.x),
		y: Math.min(start.y, end.y),
		width: Math.abs(end.x - start.x),
		height: Math.abs(end.y - start.y),
		lineDirection,
	};
}

/**
 * `point` moved so the line from `anchor` to it is at a multiple of `stepDeg`
 * (Shift while drawing: horizontal, vertical, 45° …). The length is kept.
 */
export function constrainLineAngle(anchor: Point, point: Point, stepDeg = 15): Point {
	const dx = point.x - anchor.x;
	const dy = point.y - anchor.y;
	const len = Math.hypot(dx, dy);
	if (len === 0 || !(stepDeg > 0)) return { x: point.x, y: point.y };
	const step = (stepDeg * Math.PI) / 180;
	const angle = Math.round(Math.atan2(dy, dx) / step) * step;
	// Snap tiny float noise so a horizontal line stays exactly horizontal.
	const cx = Math.round(Math.cos(angle) * 1e9) / 1e9;
	const sy = Math.round(Math.sin(angle) * 1e9) / 1e9;
	return { x: anchor.x + cx * len, y: anchor.y + sy * len };
}

/**
 * The patch that moves one end of `data` to `point` (the other end stays). A
 * rotated line is turned into an unrotated one (the angle goes into its ends).
 * `constrain` keeps the line at a multiple of 15° (Shift).
 */
export function moveLineEnd(
	data: ShapeData,
	which: LineEnd,
	point: Point,
	opts: { constrain?: boolean } = {},
): Partial<LineShapeData> {
	const ends = getLineEnds(data);
	const fixed = which === "start" ? ends.end : ends.start;
	const moved = opts.constrain ? constrainLineAngle(fixed, point) : point;
	const box = which === "start" ? lineFromEnds(moved, fixed) : lineFromEnds(fixed, moved);
	const patch: Partial<LineShapeData> = { ...box };
	if (safeRotation(data.rotation) !== 0) patch.rotation = 0;
	return patch;
}

const FLIP_X: Record<LineDirection, LineDirection> = {
	"down-right": "down-left",
	"down-left": "down-right",
	"up-right": "up-left",
	"up-left": "up-right",
};
const FLIP_Y: Record<LineDirection, LineDirection> = {
	"down-right": "up-right",
	"up-right": "down-right",
	"down-left": "up-left",
	"up-left": "down-left",
};

/** `ShapeDefinition.flip`: mirror the direction on the flipped axes. */
export function flipLine(
	data: ShapeData,
	axes: { x: boolean; y: boolean },
): Partial<LineShapeData> {
	let dir = directionOf(data);
	if (axes.x) dir = FLIP_X[dir];
	if (axes.y) dir = FLIP_Y[dir];
	return dir === directionOf(data) ? {} : { lineDirection: dir };
}

/** Screen-independent slack (world units) added to half the stroke width for hits. */
const HIT_SLACK = 4;

function distanceToSegment(p: Point, a: Point, b: Point): number {
	const dx = b.x - a.x;
	const dy = b.y - a.y;
	const lengthSq = dx * dx + dy * dy;
	if (lengthSq === 0) return Math.hypot(p.x - a.x, p.y - a.y);
	const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lengthSq));
	return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

/** The arrow head triangles drawn for `data` (in its unrotated frame). */
export function getLineArrowHeads(data: ShapeData): [Point, Point, Point][] {
	const line = asLine(data);
	const { start, end } = getLineLocalEnds(data);
	const size = arrowSizeFor(data.style.strokeWidth);
	const heads: [Point, Point, Point][] = [];
	if (hasEndArrow(line.arrowHead)) {
		const head = arrowHeadPoints(end, start, size);
		if (head) heads.push(head);
	}
	if (hasStartArrow(line.arrowHead)) {
		const head = arrowHeadPoints(start, end, size);
		if (head) heads.push(head);
	}
	return heads;
}

/**
 * Hit test in the unrotated frame (wrap with `withRotation`): near the line
 * (half the stroke width plus a little) or inside an arrow head.
 */
export function hitTestLine(data: ShapeData, point: Point): boolean {
	const { start, end } = getLineLocalEnds(data);
	const sw = Number.isFinite(data.style.strokeWidth) ? Math.max(0, data.style.strokeWidth) : 2;
	if (distanceToSegment(point, start, end) <= sw / 2 + HIT_SLACK) return true;
	return getLineArrowHeads(data).some((head) => pointInPolygon(point, head));
}

/**
 * Where the drawn stroke stops at an end with an arrow head: pulled back half a
 * head so a thick (round-capped) stroke doesn't poke out past the head's tip.
 */
function strokeEnd(tip: Point, from: Point, pullBack: number): Point {
	const len = Math.hypot(tip.x - from.x, tip.y - from.y);
	if (len === 0) return tip;
	const d = Math.min(pullBack, len / 2);
	return { x: tip.x - ((tip.x - from.x) / len) * d, y: tip.y - ((tip.y - from.y) / len) * d };
}

export function renderLine(data: ShapeData) {
	const line = asLine(data);
	const { start, end } = getLineLocalEnds(data);
	const sw = data.style.strokeWidth;
	const pullBack = arrowSizeFor(sw) / 2;
	const a = hasStartArrow(line.arrowHead) ? strokeEnd(start, end, pullBack) : start;
	const b = hasEndArrow(line.arrowHead) ? strokeEnd(end, start, pullBack) : end;
	const heads = getLineArrowHeads(data);
	return (
		<g opacity={data.style.opacity}>
			<line
				x1={a.x}
				y1={a.y}
				x2={b.x}
				y2={b.y}
				stroke={data.style.stroke}
				strokeWidth={sw}
				strokeLinecap="round"
				{...lineDashProps(line.lineStyle, sw)}
			/>
			{heads.map((head, i) => (
				<polygon
					// biome-ignore lint/suspicious/noArrayIndexKey: at most two fixed heads
					key={i}
					points={head.map((p) => `${p.x},${p.y}`).join(" ")}
					fill={data.style.stroke}
					stroke={data.style.stroke}
					strokeWidth={1}
					strokeLinejoin="round"
				/>
			))}
		</g>
	);
}

/**
 * A plain solid line is a GPU polyline; one with arrow heads or a dash pattern
 * is left to the DOM renderer (the GPU renderer has no triangles or dashes).
 */
export function lineGpuPrimitive(data: ShapeData): GpuPrimitive | null {
	const line = asLine(data);
	if ((line.arrowHead ?? "none") !== "none") return null;
	if ((line.lineStyle ?? "solid") !== "solid") return null;
	// The polyline has no rotation: give it the rotated ends.
	const { start, end } = getLineEnds(data);
	// Pad by half the stroke so a horizontal / vertical line's bounds aren't
	// zero-sized (the GPU renderer skips those).
	const pad = Math.max(
		0.5,
		(Number.isFinite(data.style.strokeWidth) ? data.style.strokeWidth : 2) / 2,
	);
	return {
		kind: "polyline",
		bounds: {
			x: Math.min(start.x, end.x) - pad,
			y: Math.min(start.y, end.y) - pad,
			width: Math.abs(end.x - start.x) + 2 * pad,
			height: Math.abs(end.y - start.y) + 2 * pad,
		},
		vertices: new Float32Array([start.x, start.y, end.x, end.y]),
		fill: [0, 0, 0, 0],
		stroke: cssColorToRgbaOrDefault(data.style.stroke),
		strokeWidth: data.style.strokeWidth,
		opacity: data.style.opacity,
	};
}

/** AI / debug view: the ends and the arrow settings with their defaults filled in. */
export function lineFields(shape: ShapeData): Record<string, unknown> {
	const line = asLine(shape);
	const { start, end } = getLineEnds(shape);
	return {
		start,
		end,
		arrowHead: line.arrowHead ?? "none",
		lineStyle: line.lineStyle ?? "solid",
	};
}

export function createDefaultLine(params: { id: string; x: number; y: number }): LineShapeData {
	return {
		id: params.id,
		type: "line",
		x: params.x,
		y: params.y,
		width: 100,
		height: 0,
		style: { ...DEFAULT_STYLE, fill: "transparent" },
	};
}

export function createDefaultArrowLine(params: {
	id: string;
	x: number;
	y: number;
}): LineShapeData {
	return { ...createDefaultLine(params), arrowHead: "forward" };
}

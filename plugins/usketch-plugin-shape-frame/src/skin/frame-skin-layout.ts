// Where a skin's pieces go on a frame: the four corners and the tiles of the four
// edges, in the frame's own box (world units, origin at its top-left). Pure.
import type {
	FrameCorner,
	FrameEdgeFit,
	FrameSide,
	FrameSkin,
	FrameSkinPiece,
	FrameSkinPlacement,
} from "./frame-skin-types.js";

/** Most tiles one edge is cut into; a longer edge gets longer tiles. */
export const MAX_TILES_PER_EDGE = 200;

/** A box in the frame, before its turn: centre, size, and the turn (deg, clockwise). */
export interface FrameSkinBox {
	/** Centre of the box in the frame. */
	cx: number;
	cy: number;
	/** Size before turning (an edge: length × thickness when turned, else as it appears). */
	width: number;
	height: number;
	/** Clockwise turn about the centre: 0, 90, 180 or 270. */
	rotation: number;
}

export interface FrameSkinCornerPlacement {
	position: FrameCorner;
	piece: FrameSkinPiece;
	box: FrameSkinBox;
}

/** A tile within its edge box: its offset along the edge and its length (the box clips it). */
export interface FrameSkinTile {
	offset: number;
	length: number;
}

export interface FrameSkinEdgePlacement {
	position: FrameSide;
	piece: FrameSkinPiece;
	/** The edge's box; tiles run along its long axis (x when `along` is "x"). */
	box: FrameSkinBox;
	along: "x" | "y";
	tiles: FrameSkinTile[];
}

export interface FrameSkinLayout {
	/**
	 * The edge width used (world units): the skin's, scaled, and no wider than leaves the
	 * inside of the frame (at most half its short side inside, its short side on the edge).
	 */
	thickness: number;
	/** How far the skin reaches outside the frame's box (world units): 0 when `inside`. */
	outset: number;
	corners: FrameSkinCornerPlacement[];
	edges: FrameSkinEdgePlacement[];
}

/** Share of the edge width that lies outside the frame's box, by named placement. */
const OUTSIDE_SHARE: Record<Exclude<FrameSkinPlacement, number>, number> = {
	inside: 0,
	center: 0.5,
	outside: 1,
};

/** Share of the edge width outside the box for `placement`: 0…1 (default, NaN and junk: 0). */
export function frameSkinOutsideShare(placement: FrameSkinPlacement | undefined): number {
	if (typeof placement === "number") {
		return Number.isNaN(placement) ? 0 : Math.min(1, Math.max(0, placement));
	}
	return placement !== undefined && Object.hasOwn(OUTSIDE_SHARE, placement)
		? OUTSIDE_SHARE[placement]
		: 0;
}

const CORNER_TURN: Record<FrameCorner, number> = { tl: 0, tr: 90, br: 180, bl: 270 };
const SIDE_TURN: Record<FrameSide, number> = { top: 0, right: 90, bottom: 180, left: 270 };

/** Positive finite `n`, else `fallback`. */
function positive(n: number | undefined, fallback: number): number {
	return typeof n === "number" && Number.isFinite(n) && n > 0 ? n : fallback;
}

/**
 * The tiles covering an edge of `length` with tiles of `tileLength`, by `fit`. Pure.
 * Each tile is `{ offset, length }` along the edge; `repeat` tiles may reach past both
 * ends (the edge's box clips them).
 */
export function layoutEdgeTiles(
	length: number,
	tileLength: number,
	fit: FrameEdgeFit,
): FrameSkinTile[] {
	if (!(length > 0)) return [];
	if (fit === "stretch" || !(tileLength > 0)) return [{ offset: 0, length }];
	// Never more than MAX_TILES_PER_EDGE: stretch the tile instead.
	const tile = Math.max(tileLength, length / MAX_TILES_PER_EDGE);
	if (fit === "round") {
		const count = Math.max(1, Math.round(length / tile));
		const each = length / count;
		return Array.from({ length: count }, (_, i) => ({ offset: i * each, length: each }));
	}
	// repeat: whole tiles, centred, cut equally at both ends. `count · tile ≥ length`, so
	// the run [start, start + count · tile] covers the whole edge.
	const count = Math.ceil(length / tile);
	const start = (length - count * tile) / 2;
	return Array.from({ length: count }, (_, i) => ({ offset: start + i * tile, length: tile }));
}

/**
 * Where `skin`'s pieces go on a `width` × `height` frame at `scale`. Pure.
 *
 * Corners are `t` × `t` squares (`t` = thickness × scale). Edges run between the corners.
 * Pieces without an override are the top-left corner / top edge turned into place;
 * overrides are drawn as they appear. `skin.placement` moves the whole ring outward by
 * `outset` (half the edge width for `center`, all of it for `outside`, the given share for
 * a number), so the pieces may have negative coordinates or reach past `width` / `height`.
 */
export function layoutFrameSkin(
	skin: FrameSkin,
	width: number,
	height: number,
	scale = 1,
): FrameSkinLayout {
	const s = positive(scale, 1);
	const w = Math.max(0, width);
	const h = Math.max(0, height);
	const share = frameSkinOutsideShare(skin.placement);
	// The part of the edge inside the box, `t · (1 − share)`, may take at most half its
	// short side; an `outside` skin takes none of it, so any width fits.
	const inner = 1 - share;
	const cap = inner > 0 ? Math.min(w, h) / 2 / inner : Number.POSITIVE_INFINITY;
	const t = Math.min(positive(skin.thickness, 1) * s, cap);
	const outset = t > 0 ? t * share : 0;
	const layout: FrameSkinLayout = { thickness: t, outset, corners: [], edges: [] };
	if (!(t > 0)) return layout;

	// The ring's outer box: the frame's box grown by `outset` on every side.
	const left = -outset;
	const top = -outset;
	const right = w + outset;
	const bottom = h + outset;
	const ringWidth = right - left;
	const ringHeight = bottom - top;
	const cornerCentre: Record<FrameCorner, [number, number]> = {
		tl: [left + t / 2, top + t / 2],
		tr: [right - t / 2, top + t / 2],
		br: [right - t / 2, bottom - t / 2],
		bl: [left + t / 2, bottom - t / 2],
	};
	for (const position of ["tl", "tr", "br", "bl"] as const) {
		const own = position === "tl" ? undefined : skin.corners?.[position];
		const [cx, cy] = cornerCentre[position];
		layout.corners.push({
			position,
			piece: own ?? skin.corner,
			box: { cx, cy, width: t, height: t, rotation: own ? 0 : CORNER_TURN[position] },
		});
	}

	const fit = skin.edgeFit ?? "round";
	const tileLength = positive(skin.tileLength, positive(skin.thickness, 1)) * s;
	const sides: { position: FrameSide; cx: number; cy: number; length: number }[] = [
		{ position: "top", cx: w / 2, cy: top + t / 2, length: ringWidth - 2 * t },
		{ position: "right", cx: right - t / 2, cy: h / 2, length: ringHeight - 2 * t },
		{ position: "bottom", cx: w / 2, cy: bottom - t / 2, length: ringWidth - 2 * t },
		{ position: "left", cx: left + t / 2, cy: h / 2, length: ringHeight - 2 * t },
	];
	for (const { position, cx, cy, length } of sides) {
		if (!(length > 0)) continue;
		const own = position === "top" ? undefined : skin.edges?.[position];
		const tiles = layoutEdgeTiles(length, tileLength, fit);
		const vertical = position === "left" || position === "right";
		if (own) {
			// Drawn as it appears: a vertical side's tiles run down its box.
			layout.edges.push({
				position,
				piece: own,
				box: {
					cx,
					cy,
					width: vertical ? t : length,
					height: vertical ? length : t,
					rotation: 0,
				},
				along: vertical ? "y" : "x",
				tiles,
			});
		} else {
			// The top edge turned into place: a length × t box, turned about its centre.
			layout.edges.push({
				position,
				piece: skin.edge,
				box: { cx, cy, width: length, height: t, rotation: SIDE_TURN[position] },
				along: "x",
				tiles,
			});
		}
	}
	return layout;
}

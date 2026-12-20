import type { ReactNode } from "react";
import type { FrameShapeData } from "../types.js";

/** A corner of a frame: top-left, top-right, bottom-right, bottom-left. */
export type FrameCorner = "tl" | "tr" | "br" | "bl";
/** A side of a frame. */
export type FrameSide = "top" | "right" | "bottom" | "left";

/**
 * How an edge piece fills the length of its side (between the two corners).
 * - `stretch`: one piece, stretched to the whole length.
 * - `repeat`: tiles of `tileLength`, centred; the two end tiles are cut.
 * - `round`: as many whole tiles as fit best, each squeezed or stretched a little so
 *   none is cut (like CSS `border-image-repeat: round`).
 *
 * Only `repeat` cuts what the tiles draw past the edge's box (its end tiles reach past
 * both ends). With `stretch` / `round`, a piece may draw past its box and is shown whole,
 * e.g. a row of things that overlap each other and reach under the corners.
 */
export type FrameEdgeFit = "stretch" | "repeat" | "round";

/**
 * Where a skin's edges sit against the frame's box.
 * - `inside`: within the box, from its edge inward (the box keeps its size on screen).
 * - `center`: on the box's edge, half outside and half inside (like a thick border line).
 * - `outside`: around the box, from its edge outward (the whole inside stays free).
 * - a number from 0 to 1: the share of the edge width that lies outside the box, for art
 *   whose line is not centred in its band (e.g. `0.25` puts the box's edge a quarter of
 *   the way in from the outer side). `inside` is 0, `center` 0.5 and `outside` 1. A number
 *   outside 0…1 is clamped to it, and NaN (like an unknown name) is `inside`.
 *
 * The skin is drawn only: the frame's bounds and hit area stay its box, so a skin that
 * reaches outside it is not selectable there and is not part of its bounds.
 */
export type FrameSkinPlacement = "inside" | "center" | "outside" | number;

/** What a piece's render function is given. */
export interface FrameSkinPieceProps {
	/** Size of the box the piece fills, in world units (before it is turned into place). */
	width: number;
	height: number;
	/** Where the piece goes. */
	position: FrameCorner | FrameSide;
	/** For an edge: this tile's index along the side, and how many tiles the side has. */
	index: number;
	count: number;
	/**
	 * For an edge: the length of its whole side of the skin, from the outer end of one corner
	 * to the other (world units), and where this tile's box starts along it, from the end the
	 * piece starts at (its left end, or its top end for a side drawn down). Lets a piece line
	 * up what it draws with the corners. For a corner: its size and 0.
	 */
	sideLength: number;
	sideOffset: number;
	/**
	 * The frame being drawn. Pieces are not drawn again when the frame only moves (`x` /
	 * `y` change), so draw in the piece's own box, not from the frame's position.
	 */
	shape: FrameShapeData;
}

/**
 * One piece of a skin: an image (an SVG or bitmap URL / data URL), or a render function
 * returning DOM or inline SVG.
 *
 * An image fills its box with `object-fit: fill`. An SVG keeps its own aspect ratio
 * inside that box unless it says `preserveAspectRatio="none"`, so give an edge SVG
 * that attribute when it should stretch with the tile.
 *
 * Draw with images or plain DOM / inline SVG paths: the GPU 3D view copies the frame's
 * DOM into a picture, which keeps `<img>` and inline SVG but drops CSS
 * `background-image` / `border-image` URLs and SVG `<image>` elements.
 */
export type FrameSkinPiece =
	| { src: string }
	| { render: (props: FrameSkinPieceProps) => ReactNode };

/**
 * A named decoration for a frame's edges and corners (like a 9-slice border).
 *
 * The skin gives one corner (drawn as the top-left one) and one edge (drawn as the top
 * one, left to right, with its outside at the top). The other corners and sides are
 * the same pieces turned by 90° steps around the frame. A position can be given its own
 * piece instead (`corners` / `edges`); those are drawn as they appear, not turned.
 */
export interface FrameSkin {
	/** Unique id, stored on the frames that use the skin. */
	id: string;
	/** Name shown in the HUD. */
	label: string;
	/** Width of the edges, in world units at scale 1. Each corner is a square of this size. */
	thickness: number;
	/** The top-left corner. */
	corner: FrameSkinPiece;
	/** Pieces for the other corners, drawn as they appear (not turned). */
	corners?: Partial<Record<Exclude<FrameCorner, "tl">, FrameSkinPiece>>;
	/** The top edge (left to right, outside at the top). */
	edge: FrameSkinPiece;
	/** Pieces for the other sides, drawn as they appear (not turned). */
	edges?: Partial<Record<Exclude<FrameSide, "top">, FrameSkinPiece>>;
	/** How an edge fills its side. Default `"round"`. */
	edgeFit?: FrameEdgeFit;
	/** Length of one edge tile along its side, at scale 1 (`repeat` / `round`). Default `thickness`. */
	tileLength?: number;
	/** Where the edges sit against the frame's box. Default `"inside"`. */
	placement?: FrameSkinPlacement;
}

/** The skin a frame uses, stored on the frame (`FrameShapeData.frameSkin`). */
export interface FrameSkinRef {
	/** A registered {@link FrameSkin}'s id. Unregistered: the frame draws its plain border. */
	id: string;
	/** Multiplies the skin's thickness and tile length. Default 1. */
	scale?: number;
}

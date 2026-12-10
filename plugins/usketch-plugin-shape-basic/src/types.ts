import type { ArrowHead, LineStyle } from "@edv4h/usketch-shape-utils";
import type { ShapeData } from "@edv4h/usketch-shared";

/** Rectangle shape extension: intrinsic data for the `rectangle` shape. */
export interface RectangleShapeData extends ShapeData {
	cornerRadius?: number;
}

/**
 * Optional editable label shared by the 2D geo shapes (rectangle/ellipse/…),
 * mirroring the sticky/text fields so the shared editable-text controller works.
 */
export interface GeoTextData {
	text?: string;
	fontSize?: number;
	/** Horizontal text alignment. Undefined keeps the legacy "center". */
	textAlign?: "start" | "center" | "end";
	/** Vertical text alignment inside the shape. Undefined keeps the legacy "middle". */
	verticalAlign?: "start" | "middle" | "end";
	/** Undefined keeps the legacy "normal". */
	fontWeight?: "normal" | "bold";
	isEditing?: boolean;
}

export type ArrowDirection = "right" | "left" | "up" | "down";

/** Arrow shape extension: which way the head points (unset = `"right"`, legacy). */
export interface ArrowShapeData extends ShapeData {
	direction?: ArrowDirection;
}

/**
 * Which way a `line` runs from its start point to its end point. The start and
 * end are opposite corners of the shape's box (x/y/width/height), so moving,
 * aligning or resizing the box moves the ends with it. Unset = `"down-right"`
 * (top-left to bottom-right, how lines were drawn before).
 */
export type LineDirection = "down-right" | "down-left" | "up-right" | "up-left";

/** Line shape extension: a straight line with optional arrow heads. All optional. */
export interface LineShapeData extends ShapeData {
	/** Start→end direction (see {@link LineDirection}). Unset = `"down-right"`. */
	lineDirection?: LineDirection;
	/** Arrow heads (`forward` = at the end point). Unset = `"none"`. */
	arrowHead?: ArrowHead;
	/** Stroke style. Unset = `"solid"`. Arrow heads are always solid. */
	lineStyle?: LineStyle;
}

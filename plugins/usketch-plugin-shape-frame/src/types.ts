import type { ShapeData } from "@edv4h/usketch-shared";
import type { FrameSkinRef } from "./skin/frame-skin-types.js";

/** Frame shape extension: intrinsic data for the `frame` shape. */
export interface FrameShapeData extends ShapeData {
	frameTitle?: string;
	name?: string;
	/** Decoration drawn on the edges and corners. Absent: the plain border. */
	frameSkin?: FrameSkinRef;
}

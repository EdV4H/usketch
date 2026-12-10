export { createFramePlugin, type FramePluginOptions } from "./plugin.js";
export {
	type FrameSkinBox,
	type FrameSkinCornerPlacement,
	type FrameSkinEdgePlacement,
	type FrameSkinLayout,
	type FrameSkinTile,
	frameSkinOutsideShare,
	layoutEdgeTiles,
	layoutFrameSkin,
	MAX_TILES_PER_EDGE,
} from "./skin/frame-skin-layout.js";
export { createFrameSkinRegistry, type FrameSkinRegistry } from "./skin/frame-skin-registry.js";
export {
	createFrameSkinApi,
	type FrameSkinApi,
	frameSkinService,
	getFrameShapes,
	getFrameSkinApi,
	MAX_FRAME_SKIN_SCALE,
	MIN_FRAME_SKIN_SCALE,
	setFrameSkin,
	setFrameSkinScale,
} from "./skin/frame-skin-service.js";
export type {
	FrameCorner,
	FrameEdgeFit,
	FrameSide,
	FrameSkin,
	FrameSkinPiece,
	FrameSkinPieceProps,
	FrameSkinPlacement,
	FrameSkinRef,
} from "./skin/frame-skin-types.js";
export type { FrameShapeData } from "./types.js";

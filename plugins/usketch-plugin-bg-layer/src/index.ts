export {
	type ColorBackdropParams,
	colorBackdropKind,
	parseColorParams,
} from "./kinds/color.js";
export {
	createImageBackdropKind,
	cssUrl,
	DEFAULT_IMAGE_TILE_SIZE,
	type ImageBackdropFit,
	type ImageBackdropKindOptions,
	type ImageBackdropParams,
	isImageBackdropSrc,
} from "./kinds/image.js";
export { BackdropPatternBox } from "./pattern-box.js";
export {
	BG_LAYER_IDS,
	BG_LAYER_PLUGIN_ID,
	type BgLayerApi,
	type BgLayerPluginOptions,
	bgLayerService,
	createBgLayerPlugin,
	DEFAULT_BG_LAYER_ORDER,
} from "./plugin.js";
export {
	DEFAULT_DIM_COLOR,
	parseBackdropSpec,
	type ResolvedBackdrop,
	resolveBackdrop,
	resolveBackdropAnchor,
} from "./spec.js";
export type {
	BackdropAnchor,
	BackdropExportContext,
	BackdropKind,
	BackdropRenderContext,
	BackdropSource,
	BackdropSpec,
} from "./types.js";

export {
	type FreedrawConfig,
	type FreedrawConfigInput,
	FreedrawConfigSchema,
	parseFreedrawConfig,
} from "./config.js";
export type {
	FinalizedStroke,
	FreedrawPenDefinition,
	PenCommitContext,
	PenSizeRange,
} from "./custom-pens.js";
export {
	type Nearest,
	nearestOnPolyline,
	type SnappedEndpoints,
	snapEndpoints,
} from "./endpoint-snap.js";
export {
	type FreedrawApi,
	type FreedrawCurrentSettings,
	type FreedrawPenInfo,
	freedrawService,
	getFreedrawApi,
	listPens,
} from "./freedraw-service.js";
export { penHalfWidth } from "./geometry/hit.js";
export { DEFAULT_PEN, PEN_KINDS, PEN_META, PRESET_COLORS } from "./pen-meta.js";
export { createFreedrawPlugin, type FreedrawPluginOptions } from "./plugin.js";
export type { FreedrawMode } from "./settings-store.js";
export type { FreedrawHitTestMode } from "./shape.js";
export {
	CROSSING_JOIN_MODES,
	type CrossingJoinMode,
	findStrokeCrossings,
	isCrossingJoinMode,
	lengthAlong,
	mergeCrossings,
	type PolylineCrossing,
	pointAt,
	polylineCrossings,
	type StrokeCrossings,
	type StrokeJoinModes,
	strokeJoinModes,
	trimOvershoots,
} from "./stroke-crossings.js";
export { createJoinGroupCommand } from "./stroke-group.js";
export type {
	FreedrawShapeData,
	PenId,
	PenKind,
	StrokeCrossing,
	StrokeJoins,
	StrokePoint,
} from "./types.js";

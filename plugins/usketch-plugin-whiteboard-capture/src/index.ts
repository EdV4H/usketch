export { type CaptureBoardInput, type CaptureBoardResult, captureBoard } from "./capture-board.js";
export { CapturePanel, defaultQuad } from "./capture-panel.js";
export {
	createWhiteboardCaptureApi,
	getWhiteboardCaptureApi,
	type WhiteboardCaptureApi,
	whiteboardCaptureService,
} from "./capture-service.js";
export {
	browserCaptureDeps,
	type CameraDevice,
	type CameraExposure,
	type CapturePhase,
	type CaptureSession,
	type CaptureSessionDeps,
	type CaptureSessionState,
	createCaptureSession,
	isCameraSupported,
	readExposure,
} from "./capture-session.js";
export {
	BOARD_SHAPES,
	type BoardShape,
	boardAspect,
	type CaptureSettings,
	type CaptureSettingsStore,
	createCaptureSettingsStore,
	DEFAULT_CAPTURE_SETTINGS,
} from "./capture-settings.js";
export {
	CAPTURED_KEY,
	type CapturedTag,
	type CaptureTargetTag,
	capturedLineIds,
	createAddCaptureFrameCommand,
	createCaptureFrame,
	createReplaceCapturedCommand,
	DEFAULT_FRAME_WIDTH,
	findCaptureTarget,
	INK_STROKE_COLORS,
	readCapturedTag,
	readTargetTag,
	selectedCaptureTarget,
	strokesToShapes,
	TARGET_KEY,
} from "./capture-shapes.js";
export {
	CAPTURE_PANEL_ID,
	createWhiteboardCapturePlugin,
	WHITEBOARD_CAPTURE_PLUGIN_ID,
	type WhiteboardCapturePluginOptions,
} from "./plugin.js";
export { type CornerSource, type DetectedCorners, detectBoardCorners } from "./vision/corners.js";
export {
	applyHomography,
	type Homography,
	insetQuad,
	type Pt,
	type Quad,
	rectQuad,
	solveHomography,
	warpRgba,
} from "./vision/homography.js";
export {
	DEFAULT_INK_THRESHOLD,
	type ExtractInkOptions,
	estimateBackground,
	extractInk,
	INK_COLORS,
	type InkColor,
	type InkImage,
	measureFrameInsets,
} from "./vision/ink.js";
export {
	boardImageSize,
	naturalLongSide,
	type ProcessBoardOptions,
	type ProcessBoardResult,
	processBoardFrame,
	type RgbaImage,
	refineCorners,
	warpBoard,
} from "./vision/pipeline.js";
export {
	distanceTransform,
	type InkStroke,
	joinPolylines,
	pruneSpurs,
	simplifyPolyline,
	thin,
	traceSkeleton,
	type VectorizeOptions,
	type VectorizeResult,
	vectorizeInk,
} from "./vision/vectorize.js";

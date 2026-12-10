// The board's height (ground + solid providers)
export {
	type BoardHeightApi,
	boardHeight,
	boardHeightService,
	createBoardHeight,
	type HeightKind,
	type HeightProvider,
} from "./board-height.js";
export {
	anchorPx,
	createFollowView,
	easeFollowFocus,
	FOLLOW_CAMERA_HEIGHT_SMOOTHING,
	type FollowFocus,
	type FollowTarget,
	type FollowViewDriver,
	type FollowViewMode,
	type FollowViewOptions,
	type FollowViewStep,
	followCameraHeight,
	followRotation,
	followView,
	followViewport,
	sameViewport,
	smoothingAlpha,
	turnedByView,
} from "./follow-view.js";
// Ground decals (things painted onto the ground surface, e.g. by a terrain renderer)
export {
	ALL_GROUND_DECAL_VIEWS,
	createGroundDecalRegistry,
	decalRectsMeet,
	type GroundDecal,
	type GroundDecalApi,
	type GroundDecalArea,
	type GroundDecalEntry,
	type GroundDecalRect,
	type GroundDecalView,
	groundDecalService,
	groundDecals,
} from "./ground-decal.js";
// Ground height (terrain elevation shared across plugins)
export { type GroundHeightApi, groundHeightService } from "./ground-height.js";
// Board history (content-addressed snapshots, diff, restore)
export { canonicalJson } from "./history/canonical-json.js";
export type { ShapeFieldChange, TreeDiff } from "./history/diff.js";
export { diffShapeFields, diffTrees } from "./history/diff.js";
export type { HistoryObjectKind } from "./history/hash.js";
export { hashHistoryObject } from "./history/hash.js";
export type {
	BoardSnapshot,
	HistoryCommit,
	HistoryCommitTrigger,
	HistoryObject,
	HistoryTreeEntries,
	ShapeCollection,
} from "./history/objects.js";
export {
	createBlob,
	createCommit,
	createTree,
	HISTORY_EXCLUDED_SHAPE_KEYS,
	normalizeShapeForHistory,
	parseBlob,
	parseCommit,
	parseTree,
	shapeEntries,
	snapshotShapes,
} from "./history/objects.js";
export type { RestoreOptions, RestorePlan } from "./history/restore.js";
export {
	applyRestorePlan,
	createRestoreCommand,
	isEmptyRestorePlan,
	planRestore,
} from "./history/restore.js";
// Permanent removal (ids that never come back through undo, restore or sync)
export { isPermanentlyRemoved, removeShapePermanently } from "./permanent-removal.js";
// Permissions (the port any permission system plugs into)
export {
	allowAllPermissions,
	createStaticPermissionProvider,
	denyAllPermissions,
	isPermitted,
	PERMISSIONS,
	type Permission,
	type PermissionProvider,
	type PermissionResource,
	type PermissionRule,
	type PermissionSnapshot,
	type PermissionSubject,
	permissionsOf,
	type ServerPermissionResolver,
	type StaticPermissionProvider,
	scopePermissions,
} from "./permissions.js";
// 3D view state (Mode 7 etc.) shared across plugins
export {
	cameraEye,
	type GroundProjection,
	type GroundRayOptions,
	isOccluded,
	type Mat4,
	type OcclusionOptions,
	type ProjectionCamera,
	projectStagePoint,
	projectWorld,
	type StageSize,
	type TiltCss,
	tiltCss,
	tiltOrigin,
	unprojectOnGround,
	unprojectStagePoint,
	unprojectWorld,
	type View3dProjection,
	viewMatrix,
	type WorldPoint3d,
} from "./projection-3d.js";
// Read-only pages (view-only viewers)
export { applyExternal, isReadOnly, isToolUsable } from "./read-only.js";
// Render-only overrides (draw a shape differently this frame without writing the store)
export {
	applyRenderOverrides,
	createRenderOverrideRegistry,
	mergeRenderOverride,
	type RenderOverrideRegistry,
	readShapeRenderFx,
	renderFxStyle,
	SHAPE_RENDER_FX_KEY,
	type ShapeRenderFx,
	type ShapeRenderOverride,
} from "./render-overrides.js";
// Service seam (typed host-facing plugin APIs over ctx.services / app.services)
export { defineService, type ServiceHandle } from "./service.js";
export {
	createShapeClaims,
	type ShapeClaimsApi,
	shapeClaims,
	shapeClaimsService,
	unionShapeIds,
} from "./shape-claims.js";
// The solids 3D shapes make on the ground (a solid provider on the board's height)
export {
	areaContains,
	buildColliderIndex,
	COLLIDER_CELL,
	type ColliderArea,
	type ColliderIndex,
	colliderFor,
	createShapeSolids,
	MIN_STAND_RADIUS,
	SHAPE_SOLIDS_PROVIDER_ID,
	type ShapeSolidsApi,
	type ShapeSolidsOptions,
	type ShapeView3dCollider,
	STAND_WALL_THICKNESS,
	shapeSolidsService,
	shapeView3dAnchor,
	shapeView3dFoot,
	solidHeightAt,
} from "./shape-solids.js";
// A shape's 3D look (ShapeData.view3d) and a shape type's (ShapeDefinition.view3d)
export {
	DEFAULT_SHAPE_VIEW_3D,
	DEFAULT_VIEW_3D_HEIGHT,
	DEFAULT_VIEW_3D_TYPE_MODES,
	LEGACY_SHAPE_VIEW_3D_KEY,
	MAX_VIEW_3D_HEIGHT,
	normalizeShapeView3d,
	rawShapeView3d,
	readShapeView3d,
	resolveShapeView3d,
	SHAPE_VIEW_3D_COLLISIONS,
	SHAPE_VIEW_3D_MODES,
	type ShapeTypeView3d,
	type ShapeView3d,
	type ShapeView3dCollision,
	type ShapeView3dFacing,
	type ShapeView3dInput,
	type ShapeView3dMode,
	type ShapeView3dRender,
	type ShapeView3dRenderContext,
	shapeTypeModes,
	shapeView3dCollision,
	shapeView3dPatch,
	storedShapeView3d,
	VIEW_3D_COLLISIONS_BY_MODE,
} from "./shape-view-3d.js";
export {
	flatQuad3d,
	flatShapeView3dHeight,
	type Quad3d,
	type ShapeView3dFaces,
	type ShapeView3dFacesView,
	shapeView3dFaces,
	type Vec3,
} from "./shape-view-3d-faces.js";
export {
	DEFAULT_VIEW3D_SHAPE_LIMITS,
	declaredView3dShapeTypes,
	GROUND_FLAT_VIEW3D,
	lerpAngle,
	sanitizeView3dShapeLimits,
	selectView3dShapes,
	type View3dShapeEntry,
	type View3dShapeLimits,
	type View3dShapeSource,
	type View3dShapeTypes,
	view3dShapeHeading,
	view3dShapeSourceService,
	view3dShapeWallColor,
} from "./shape-view-3d-layout.js";
// Extra steps inside a presentation slide (animations etc.)
export { type SlideStepProvider, slideStepService } from "./slide-steps.js";
// Solid height (what stands on the ground, e.g. raised shapes)
export { type SolidHeightApi, solidHeightService } from "./solid-height.js";
// Geometry
export type { BoundingBox, Point, Viewport } from "./types/geometry.js";
// LOD
export type { LodController, LodPolicy, LodPolicyContext, RenderMode } from "./types/lod.js";
// Plugin system
export type {
	ActionParam,
	ActionRegistry,
	BoardStore,
	CanvasPointerEvent,
	CanvasWheelEvent,
	Command,
	CommandRegistry,
	ContainerAttachHit,
	CoreEventMap,
	EventBus,
	ExternalContent,
	ExternalContentBase,
	ExternalContentFile,
	ExternalContentHandler,
	ExternalContentHandlerCtx,
	ExternalContentKind,
	ExternalContentOf,
	ExternalContentRegistry,
	ExternalContentText,
	ExternalContentUrl,
	ExternalContentVia,
	GpuPrimitive,
	GpuPrimitiveKind,
	HudPanel,
	HudRegistry,
	HudSettingsDescriptor,
	HudStatus,
	HudStatusValue,
	KeyBinding,
	KeyBindingKind,
	KeyBindingSpec,
	KeyConflict,
	KeyConflictPolicy,
	KeyGate,
	Keymap,
	Layer,
	LayerExportBackgroundContext,
	LayerManager,
	LayerRenderContext,
	LayerView3d,
	MarkdownConverter,
	MarkdownConverterContext,
	MarkdownConverterRegistry,
	MarkdownNode,
	MarkdownShapeSpec,
	PluginAction,
	PluginContext,
	PluginInfoRegistry,
	PluginTeardown,
	RenderTarget,
	SelectionForeground,
	SelectionForegroundRegistry,
	SelectionHandle,
	SelectionHandleDrag,
	SelectionHandleProvider,
	SelectionHandleRegistry,
	SelectionHandleRenderContext,
	SelectionHandleState,
	ServiceRegistry,
	ShapeChange,
	ShapeDefinition,
	ShapeRegistry,
	ShapeSerializeContext,
	ShortcutEntry,
	ShortcutMeta,
	ShortcutRegistry,
	StoreEvent,
	StoreEventType,
	ToolContext,
	ToolDefinition,
	ToolRegistry,
	TransientObject,
	TransientRegistry,
	TransientRenderer,
	UiRegistry,
	UsketchPlugin,
	ViewportAnimationConfig,
	ViewportAnimationOptions,
	ViewportConstraint,
} from "./types/plugin.js";
export { DEFAULT_SELECTION_HANDLE_HIT_RADIUS } from "./types/plugin.js";
// Shape
export type { ResizeHandle, ShapeData, ShapeStyle } from "./types/shape.js";
export { DEFAULT_STYLE } from "./types/shape.js";
// Theme
export type { Theme } from "./types/theme.js";
export { DEFAULT_THEME } from "./types/theme.js";
// Attachable (child-side)
export {
	attachableAcceptsTarget,
	getAttachableHitTest,
	isAttachable,
	isAttachableFollow,
} from "./utils/attachable.js";
// Background pattern look (bg-grid / bg-dots `bg:set-style`)
export {
	type BgStyle,
	type BgStylePatch,
	bgStylePatchTargets,
	isBgColor,
	mergeBgStyle,
	type ResolvedBgStyle,
	resolveBgStyle,
} from "./utils/bg-style.js";
// Color
export { cssColorToRgba, cssColorToRgbaOrDefault } from "./utils/color.js";
// Container
export {
	containerAccepts,
	containerWinsOverBackdrop,
	getContainerAttachHit,
	getContainerLayout,
	hasSelectableChildren,
	isContainerAutoAttach,
	isShapeContainer,
} from "./utils/container.js";
export {
	boundsToScreenRect,
	getSelectionBounds,
	overlayFrameStyle,
	screenRectToWorldBounds,
	screenToOverlay,
	screenToWorld,
	unrotatedViewport,
	viewportAnchoredAt,
	viewportRotation,
	viewportTransformStyle,
	worldToScreen,
} from "./utils/geometry.js";
// Utils
export { generateId } from "./utils/id.js";
// LOD shape projection
export type { LodShape } from "./utils/lod-shape.js";
export { toLodShape, toLodShapes } from "./utils/lod-shape.js";
// Minimap
export type {
	MinimapInput,
	MinimapRect,
	MinimapResult,
	MinimapViewportRect,
} from "./utils/minimap.js";
export { computeMinimap, minimapToSvg } from "./utils/minimap.js";
// World-anchored repeating patterns (grid, dots, tiled backdrops) in a fixed layer
export {
	flatPatternOffset,
	type RotatedPatternFrame,
	rotatedPatternFrame,
} from "./utils/pattern-frame.js";
// Resizable resolution
export { isShapeResizable, isShapeRotatable } from "./utils/resizable.js";
// Rotation
export {
	deltaToLocal,
	getRotatedAABB,
	getShapeCorners,
	getShapeWorldAABB,
	keepRotatedTopLeft,
	normalizeAngle,
	placeLocalBox,
	rectIntersectsShape,
	rotatePoint,
	safeRotation,
	shapeBoxContainsPoint,
	shortestAngleDelta,
	snapAngle,
	unrotatePoint,
	withRotation,
	wrapDeg,
} from "./utils/rotation.js";
// Shape diff
export { bidiffShape, diffShape } from "./utils/shape-diff.js";
export {
	centerOnWorld,
	easeInOutCubic,
	fitContent,
	getScreenSize,
	screenCenterWorld,
	type ViewportMoveOptions,
	zoomBy,
	zoomToLevel,
} from "./utils/viewport.js";
export {
	getShapeAABB,
	isShapeOutsideViewport,
	rectsIntersect,
	scaleRectAboutCenter,
} from "./utils/viewport-lod.js";
export { isShapeHidden, isShapeLockCascading, isShapeLocked } from "./utils/visibility.js";
// Z-order
export {
	compareZIndex,
	zIndexAfterAll,
	zIndexBeforeAll,
	zIndexBetween,
} from "./utils/z-order.js";
export {
	OCCLUDED_OPACITY,
	occludedStyle,
	type View3dApi,
	type View3dCamera,
	type View3dOcclusionApi,
	type View3dOcclusionLook,
	view3dOcclusionService,
	view3dService,
} from "./view-3d.js";
export {
	createView3dGl,
	VIEW3D_DEPTH_GLSL,
	VIEW3D_DEPTH_RANGE_PX,
	type View3dGlApi,
	type View3dGlDrawable,
	type View3dGlFrame,
	view3dGl,
	view3dGlService,
} from "./view-3d-gl.js";
export {
	type OutlineRun,
	pickView3d,
	projectQuad3d,
	quadOutlineRuns,
	rayQuad,
	type ShapeView3dQuadView,
	shapeView3dQuad,
	type View3dPick,
	type View3dPickApi,
	type View3dPickInput,
	type View3dShapeFaces,
	view3dCamera,
	view3dDragPoint,
	view3dPickService,
	view3dProjection,
	view3dRay,
	view3dShapeFacesIn,
} from "./view-3d-pick.js";
export { type View3dRendererApi, view3dRendererService } from "./view-3d-renderer.js";
export {
	CAMERA_3D_LIMITS,
	type Camera3d,
	clampCamera3d,
	clampDrawDistance,
	createView3dCell,
	DEFAULT_CAMERA_3D,
	DEFAULT_DRAW_DISTANCE,
	FLAT_VIEW_3D,
	isView3dShown,
	OVERSCAN_BUFFER_PX,
	patchView3d,
	sameView3d,
	type View3dCell,
	type View3dPatch,
	type View3dState,
	view3dCellOf,
	view3dOverscanPx,
} from "./view-3d-state.js";
export {
	createView3dTracker,
	STAGE_3D_EVENT,
	type View3dSnapshot,
	type View3dTracker,
} from "./view-3d-tracker.js";

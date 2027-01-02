import type { ComponentType, ReactElement } from "react";
import type { BoardHeightApi } from "../board-height.js";
import type { Permission, PermissionProvider } from "../permissions.js";
import type { ShapeTypeView3d } from "../shape-view-3d.js";
import type { View3dPatch, View3dState } from "../view-3d-state.js";
import type { BoundingBox, Point, Viewport } from "./geometry.js";
import type { LodController, RenderMode } from "./lod.js";
import type { ResizeHandle, ShapeData, ShapeStyle } from "./shape.js";
import type { Theme } from "./theme.js";

// ── Layer System ──

export interface LayerRenderContext {
	viewport: Viewport;
	shapes: ReadonlyMap<string, ShapeData>;
	/** Shapes sorted by zIndex ascending (back to front). Reflects any active filter. */
	shapesSorted: readonly ShapeData[];
	selection: ReadonlySet<string>;
	/**
	 * Id of the shape currently hovered (cursor over it), or `null`. Lets a
	 * custom {@link SelectionForeground} adapt the hover indicator per shape type
	 * — the hover counterpart to {@link selection}. Sourced from
	 * {@link BoardStore.getHoveredShapeId}: set by the active tool (the select
	 * tool tracks it on pointer move); `null` when no tool sets it.
	 */
	hoveredShapeId: string | null;
	theme: Theme;
	/** Current LOD render mode. Layers should adapt their output accordingly. */
	renderMode: RenderMode;
	/**
	 * The visible region in WORLD coordinates (derived from {@link viewport} and
	 * the canvas pixel size). Lets layers make per-shape viewport decisions
	 * (e.g. off-screen LOD, culling, minimap). `width`/`height` are `0` until the
	 * canvas has been measured — treat non-positive size as "unknown / no filter".
	 */
	viewportBounds: BoundingBox;
	/**
	 * While the board is shown in 3D: how far past the stage box (px, every side) a
	 * background should draw so it stays under the far ground the draw distance shows
	 * (`view3dOverscanPx`). `0` (or absent, on an older canvas) on the flat board.
	 */
	view3dOverscan?: number;
}

/**
 * How a layer is shown while the board is in 3D (see {@link Layer.view3d}):
 *
 * - `tilt`   … tilted with the ground, clipped to the draw distance.
 * - `depth`  … tilted and keeps real depth (not clipped): things rising out of the
 *              ground, such as cliffs, standing shapes and characters.
 * - `screen` … not tilted: screen UI (HUD, panels).
 * - `ground` … not tilted, because it projects itself onto the ground (e.g. a WebGL
 *              terrain mesh). Drawn like `screen`, but a renderer that sorts layers by
 *              real depth keeps it behind everything standing on the ground.
 * - `hidden` … not shown while in 3D.
 */
export type LayerView3d = "tilt" | "depth" | "screen" | "ground" | "hidden";

export type RenderTarget = "svg" | "html";

// ── GPU Rendering ──

export type GpuPrimitiveKind = "rect" | "ellipse" | "polyline" | "polygon";

export interface GpuPrimitive {
	kind: GpuPrimitiveKind;
	bounds: BoundingBox;
	cornerRadius?: number;
	vertices?: Float32Array;
	indices?: Uint16Array;
	fill: [number, number, number, number];
	stroke: [number, number, number, number];
	strokeWidth: number;
	opacity: number;
	rotation?: number;
}

export interface Layer {
	id: string;
	/**
	 * Stacking order. Layers are drawn in ascending `order`, so a higher `order`
	 * is painted later and therefore appears on top. Plugins can't see which
	 * values other plugins already use, so collisions are common; treat this as
	 * a *preferred* value and set {@link Layer.avoidCollision} to have the manager
	 * resolve a unique effective order.
	 */
	order: number;
	render: (ctx: LayerRenderContext) => ReactElement | null;
	interactable?: boolean;
	fixed?: boolean;
	/**
	 * For a `fixed` layer that draws WORLD-ANCHORED things in screen px (selection
	 * handles, guides, badges…). Under camera rotation the canvas turns the layer
	 * with the world and hands its `render` an unrotated `viewport`, so the usual
	 * `zoom·w + (x, y)` math stays correct unchanged (see `unrotatedViewport` /
	 * `screenToOverlay`). Leave unset for real screen UI (HUD, panels, banners).
	 * Content should not rely on clipping to the layer box (inner `<svg>`s are made
	 * `overflow: visible`). Full-screen `<canvas>` drawings don't fit this model.
	 */
	worldOverlay?: boolean;
	/**
	 * How the layer is shown while the board is in 3D ({@link LayerView3d}). The canvas
	 * marks its wrapper with `data-view3d`, and a 3D view tilts it accordingly. Unset is
	 * `screen` for now (a 3D view may still tilt it by its own list, e.g. Mode 7's
	 * `tiltLayerIds`); from the next major an unset layer is `tilt` unless `fixed`.
	 */
	view3d?: LayerView3d;
	/**
	 * When true, `order` is treated as a preference: if another layer already
	 * occupies the same effective order, this one is bumped up until it finds a
	 * free slot (like a dev-server picking the next open port). This gives a
	 * deterministic "sit just above whatever is already at my level" stacking
	 * without hardcoding magic gaps. Defaults to false (legacy behavior: exact
	 * `order`, ties broken by registration order).
	 */
	avoidCollision?: boolean;
	/**
	 * Bump amount per collision when {@link Layer.avoidCollision} is set. Defaults
	 * to a tiny step (1/1024) that keeps the layer below the next integer order
	 * for any realistic number of collisions (< 1024 at the same base). Set to
	 * `1` for integer, port-style bumps. Non-positive or non-finite values fall
	 * back to the default. Ignored when `avoidCollision` is falsy.
	 */
	collisionStep?: number;
	/**
	 * Marks this as a BACKGROUND layer that can be included in region exports
	 * (`exportRegion({ includeBackgroundLayers: true })` in `usketch-plugin-export`).
	 * Return SVG elements in BOARD coordinates covering `ctx.rect` (the exporter's
	 * viewBox is the rect itself, so a `patternUnits="userSpaceOnUse"` pattern lands
	 * on world multiples as-is), or `null` when the background is currently hidden.
	 * Exported backgrounds are drawn in ascending `order`, under all shapes.
	 */
	renderExportBackground?: (ctx: LayerExportBackgroundContext) => ReactElement | null;
}

/** Input to {@link Layer.renderExportBackground}. */
export interface LayerExportBackgroundContext {
	/** The exported region in board coordinates. */
	rect: BoundingBox;
	/**
	 * The zoom to draw at. Only screen-px-sized details (e.g. a 1px grid line →
	 * `1 / zoom` board units) or zoom-adaptive spacing should depend on it; `1`
	 * means "as seen at 100%", the capture-time zoom reproduces the screen look.
	 */
	zoom: number;
	/** Unique prefix for SVG ids (`<pattern id>` etc.) so layers don't collide. */
	idPrefix: string;
}

export interface LayerManager {
	register(layer: Layer): void;
	unregister(layerId: string): void;
	getLayers(): readonly Layer[];
}

// ── Selection Foreground (UI extension point) ──

/**
 * A replaceable rendering of the selection UI (handles, bounding box, marquee,
 * rotation handle, etc.). Apps and plugins can register one or more entries;
 * the registry picks a single winner using `priority` (higher wins) with
 * last-registered winning on ties.
 *
 * Priority conventions (recommended, not enforced):
 * - `0`   — plugin default (e.g. `usketch-plugin-tool-select`).
 * - `50`  — third-party plugin custom UI.
 * - `100` — `createApp({ selectionForeground })` host option.
 *
 * The `render` function has the same shape as a regular `Layer.render` so
 * the active entry can be mounted as an internal canvas layer.
 */
export interface SelectionForeground {
	id: string;
	priority: number;
	/** z-order hint when mounted as a layer. Defaults to 80. */
	order?: number;
	/** Whether the mounted layer should skip viewport transform. Defaults to true. */
	fixed?: boolean;
	/**
	 * Follow the camera rotation as a world overlay (see {@link Layer.worldOverlay}).
	 * Defaults to true — selection UI is anchored to the shapes it outlines.
	 */
	worldOverlay?: boolean;
	/** How the selection UI is shown in 3D (see {@link Layer.view3d}). Defaults to `tilt`. */
	view3d?: LayerView3d;
	render: (ctx: LayerRenderContext) => ReactElement | null;
}

export interface SelectionForegroundRegistry {
	/** Register an entry. Re-registering the same `id` replaces and bumps to last (wins on ties). */
	register(entry: SelectionForeground): () => void;
	unregister(id: string): void;
	/** The currently winning entry, or `null` when nothing is registered. */
	getActive(): SelectionForeground | null;
	/** Notified whenever the active entry changes. */
	subscribe(listener: () => void): () => void;
}

// ── Selection Handles (extension point for the select tool) ──

/**
 * One handle a plugin adds to the selection UI (e.g. a connector's anchor dots
 * and end points). The select tool draws it, hit-tests it together with its own
 * resize / rotation handles, and runs the drag, so every handle on the board
 * shares one stacking order, one coordinate system, one cursor mechanism and one
 * set of rules for when handles are hidden (while a shape is moved, resized or
 * a marquee is drawn).
 */
export interface SelectionHandle {
	/** Unique within its provider. */
	id: string;
	/** Position in WORLD coordinates. */
	point: Point;
	/** Screen-px offset added after projecting {@link point} (e.g. to clear a shape's edge). */
	offset?: Point;
	/** Hit radius in screen px. Default {@link DEFAULT_SELECTION_HANDLE_HIT_RADIUS}. */
	hitRadius?: number;
	/** CSS cursor while the pointer is over the handle (and during its drag). Default `"pointer"`. */
	cursor?: string;
	/**
	 * Shape the handle belongs to. While the pointer is over the handle this shape
	 * stays the hovered shape (a handle may sit just outside the shape), and a
	 * press that does nothing (see {@link SelectionHandleDrag.end}) selects it.
	 */
	shapeId?: string;
}

/** Default {@link SelectionHandle.hitRadius} (screen px). */
export const DEFAULT_SELECTION_HANDLE_HIT_RADIUS = 9;

/** What a {@link SelectionHandleProvider} sees when it lists its handles. */
export interface SelectionHandleState {
	store: BoardStore;
	shapes: ShapeRegistry;
	selection: ReadonlySet<string>;
	/** The select tool's hovered shape ({@link BoardStore.getHoveredShapeId}). */
	hoveredShapeId: string | null;
}

/** A drag started from a handle. The select tool forwards the pointer to it. */
export interface SelectionHandleDrag {
	move(event: CanvasPointerEvent): void;
	/**
	 * The pointer was released. Return `false` when the press did nothing (a click
	 * without a drag): the select tool then treats it as a click on the handle's
	 * {@link SelectionHandle.shapeId}.
	 */
	end(event: CanvasPointerEvent): boolean | undefined;
	/** The drag was abandoned (tool switched, plugin torn down). Undo any preview. */
	cancel(): void;
	/** Cursor during the drag. Defaults to the handle's cursor. */
	cursor?: string;
}

/** What a {@link SelectionHandleProvider} draws with. */
export interface SelectionHandleRenderContext extends SelectionHandleState {
	/**
	 * The viewport to project with. Handles are drawn in the selection overlay's
	 * frame, so under camera rotation this is the unrotated viewport (see
	 * `unrotatedViewport`); use {@link toScreen} for handle positions.
	 */
	viewport: Viewport;
	/** The provider's handles that are shown now (empty while they are hidden). */
	handles: readonly SelectionHandle[];
	/** Id of this provider's handle under the pointer, or `null`. */
	hoveredHandleId: string | null;
	/** This provider's handle is being dragged: draw the drag feedback. */
	dragging: boolean;
	/** The selection overlay colors (`select:configure`), so handles match the selection frame. */
	colors: { stroke: string; fill: string };
	/** Screen position of a handle in the overlay frame ({@link SelectionHandle.point} + offset). */
	toScreen(handle: SelectionHandle): Point;
}

/**
 * A plugin's set of selection handles. Register with
 * `ctx.ui.selectionHandles.register(provider)`.
 *
 * Precedence: the select tool's own rotation / resize handles always win, and a
 * provider handle that sits on one of them is not shown. Among providers, higher
 * `priority` is hit-tested (and drawn on top) first; within a provider, a later
 * handle in the list wins.
 */
export interface SelectionHandleProvider {
	id: string;
	/** Default 0. */
	priority?: number;
	/** The handles for the current state. Called on every render and pointer move — keep it cheap. */
	getHandles(state: SelectionHandleState): readonly SelectionHandle[];
	/** A handle was pressed. Return the drag, or `null` to ignore the press. */
	startDrag(
		handle: SelectionHandle,
		event: CanvasPointerEvent,
		ctx: ToolContext,
	): SelectionHandleDrag | null;
	/** Draw the handles (in screen px, like a `fixed` world-overlay layer). */
	render(ctx: SelectionHandleRenderContext): ReactElement | null;
}

export interface SelectionHandleRegistry {
	/** Register a provider. Re-registering the same `id` replaces it. */
	register(provider: SelectionHandleProvider): () => void;
	unregister(id: string): void;
	get(id: string): SelectionHandleProvider | undefined;
	/** Providers by `priority` (highest first), ties in registration order. */
	getAll(): readonly SelectionHandleProvider[];
	/** Notified when a provider is added or removed. */
	subscribe(listener: () => void): () => void;
}

export interface UiRegistry {
	registerSelectionForeground(entry: SelectionForeground): () => void;
	/**
	 * Handles plugins add to the selection UI; drawn and driven by the select tool.
	 * Optional so hand-built plugin contexts keep type-checking; `createApp` always
	 * provides it.
	 */
	selectionHandles?: SelectionHandleRegistry;
}

// ── External Content (drop / paste / URL handlers) ──

/**
 * The kind of payload an external-content handler operates on.
 * - `"file"` — file drop or image paste from the clipboard.
 * - `"url"`  — URL drop (text/uri-list) or pasted URL string.
 * - `"text"` — plain text drop or paste that is not a URL.
 *
 * Embeds (YouTube, Figma, Loom, …) are intentionally not their own kind —
 * register a `"url"` handler whose `match` checks the host name.
 */
export type ExternalContentKind = "file" | "url" | "text";

/** How the content arrived. Same `kind` may behave differently per source. */
export type ExternalContentVia = "drop" | "paste";

export interface ExternalContentBase {
	via: ExternalContentVia;
}

export interface ExternalContentFile extends ExternalContentBase {
	kind: "file";
	files: readonly File[];
}

export interface ExternalContentUrl extends ExternalContentBase {
	kind: "url";
	url: string;
	/** Where the URL string came from. `"uri-list"` is RFC 2483 `text/uri-list`. */
	source: "uri-list" | "text";
}

export interface ExternalContentText extends ExternalContentBase {
	kind: "text";
	text: string;
	/** Companion `text/html` payload when paste carried one (e.g. SVG markup). */
	html: string | null;
}

export type ExternalContent = ExternalContentFile | ExternalContentUrl | ExternalContentText;

/** Narrow {@link ExternalContent} to the variant matching the given kind. */
export type ExternalContentOf<K extends ExternalContentKind> = Extract<
	ExternalContent,
	{ kind: K }
>;

/**
 * Context passed to a handler's `match` and `handle`. Mirrors {@link ToolContext}
 * plus a self-reference so handlers can re-dispatch (e.g. an embed URL handler
 * that delegates to a generic URL handler on miss).
 */
export interface ExternalContentHandlerCtx {
	store: BoardStore;
	shapes: ShapeRegistry;
	commands: CommandRegistry;
	events: EventBus;
	externalContent: ExternalContentRegistry;
}

/**
 * A registered handler for one kind of external content.
 *
 * Resolution at dispatch time:
 * 1. Filter by `kind`.
 * 2. Call each handler's `match`. Errors are caught, logged, and treated as
 *    `false` so a single misbehaving handler can't block the rest.
 * 3. Among matching handlers, the highest `order` wins. On ties the
 *    most-recently-registered handler wins (last-wins) — mirroring
 *    {@link SelectionForegroundRegistry}.
 * 4. Exactly one handler's `handle` is invoked. If it throws or rejects,
 *    the error is logged and the dispatch ends — no other handler is tried.
 *
 * Priority conventions (recommended, not enforced):
 * - `0`   — plugin default (e.g. `usketch-plugin-shape-image` image-file handler).
 * - `50`  — third-party plugin.
 * - `100` — app-level override.
 */
export interface ExternalContentHandler<K extends ExternalContentKind = ExternalContentKind> {
	/** Required. Used for `unregister` and for last-wins re-register semantics. */
	id: string;
	kind: K;
	/**
	 * Side-effect-free predicate. Heavy work (fetch, decode) belongs in
	 * `handle`. If `match` throws, it is logged and treated as `false`.
	 */
	match: (content: ExternalContentOf<K>, ctx: ExternalContentHandlerCtx) => boolean;
	/**
	 * Invoked at most once per dispatch — the single winning handler. May be
	 * `async`; the registry awaits the returned promise. Errors are logged
	 * and end the dispatch (the next-best handler is NOT tried).
	 */
	handle: (content: ExternalContentOf<K>, ctx: ExternalContentHandlerCtx) => void | Promise<void>;
	/** Default `0`. Larger values win; on ties, the last-registered wins. */
	order?: number;
}

export interface ExternalContentRegistry {
	/**
	 * Register a handler. Re-registering the same `id` replaces the previous
	 * entry and bumps it to the end of insertion order (so it wins on ties).
	 * Returns an `unsubscribe` function.
	 */
	register<K extends ExternalContentKind>(handler: ExternalContentHandler<K>): () => void;
	unregister(id: string): void;
	/**
	 * Dispatch a piece of external content. Resolves to `true` if a handler's
	 * `handle` was invoked (even if it threw — the throw is logged), or
	 * `false` if no handler matched.
	 */
	dispatch<K extends ExternalContentKind>(content: ExternalContentOf<K>): Promise<boolean>;
	/** All currently-registered handlers (insertion order). For debugging / inspectors. */
	getHandlers(): readonly ExternalContentHandler[];
}

// ── Shape System ──

/**
 * Read-only canvas view passed to shape serialization hooks
 * (`serializeForAi` / `serializeForRecognition`). Intentionally minimal —
 * serializers must not mutate the store or emit events.
 */
export interface ShapeSerializeContext {
	/** All shapes currently on the canvas. Useful for cross-shape lookups
	 *  (e.g. resolving connector endpoints or nearby labels). */
	readonly shapes: ReadonlyMap<string, ShapeData>;
	/** Registry view for delegating to other shape types' serializers.
	 *  Narrowed to read-only methods so serializers can't accidentally
	 *  `register(...)` and mutate global plugin state during serialization. */
	readonly registry: Pick<ShapeRegistry, "get" | "getAll">;
}

/**
 * How much of a shape must be inside an auto-attach container to be adopted by
 * it (see {@link ShapeDefinition.container.attachHit}).
 */
export type ContainerAttachHit = "contain" | "center";

export interface ShapeDefinition {
	render: (data: ShapeData) => ReactElement;
	getBounds: (data: ShapeData) => BoundingBox;
	hitTest: (data: ShapeData, point: Point) => boolean;
	resize: (data: ShapeData, handle: ResizeHandle, delta: Point) => ShapeData;
	createDefault: (params: { id: string; x: number; y: number }) => ShapeData;
	renderTarget?: RenderTarget;
	/**
	 * How shapes of this type may show in 3D: the modes they may use, a default for
	 * shapes holding no 3D parameters of their own, and an own 3D drawing (see
	 * `ShapeTypeView3d`). Absent = the stand and float modes. A host overrides it with
	 * `ctx.shapes.configureView3d`.
	 */
	view3d?: ShapeTypeView3d;
	/**
	 * 書き出し（exportRegion / buildRegionSvg）専用の描画。あれば `render` の代わりに使う。
	 * `renderTarget: "html"` では Satori に渡されるため、インライン style のみ・フック/memo なし・同期の
	 * 純粋な要素を返すこと（className のスタイルは解釈されない）。
	 */
	renderForExport?: (data: ShapeData) => ReactElement;
	minSize?: { width: number; height: number };
	/**
	 * Whether the shape can be resized by the user. Default: `true`.
	 *
	 * Accepts a predicate `(data) => boolean` so a single shape type can vary
	 * resizability per instance (e.g. a `card` type whose `meta.cardType`
	 * decides it). Use {@link isShapeResizable} to evaluate it.
	 */
	resizable?: boolean | ((data: ShapeData) => boolean);
	/**
	 * Whether the shape can be rotated by the user (the rotation zone outside
	 * its corners when it is selected alone). Omitted → follows
	 * {@link resizable}, so existing definitions keep their behavior; set it to
	 * rotate a shape that is not resizable (e.g. a group, whose size comes from
	 * its children). Accepts a predicate like `resizable`. Use
	 * {@link isShapeRotatable} to evaluate it.
	 */
	rotatable?: boolean | ((data: ShapeData) => boolean);
	/**
	 * Container behavior for shapes with children (shapes referencing this shape
	 * via `parentId`).
	 *
	 * Which behaviors are active depends on what's registered:
	 * - **Selection resolution + move-follow** are native — `tool-helpers` /
	 *   `tool-select` read these flags directly, no extra plugin needed.
	 * - **`autoAttach` and `layout`** are driven by `@edv4h/usketch-plugin-container`;
	 *   without it, declaring them has no effect.
	 * - **Snap exclusion** of following children additionally requires
	 *   `@edv4h/usketch-plugin-snap` (the container plugin configures it).
	 *
	 * Colocated with the definition like {@link resizable} / {@link move}, and
	 * each sub-field accepts the same `boolean | (data) => boolean` predicate
	 * form so a single shape type can vary per instance (e.g. a `wireframe`
	 * type whose `meta.component === "card"` is a container). Evaluate via
	 * {@link isShapeContainer} / {@link hasSelectableChildren} /
	 * {@link getContainerLayout}. Omit for non-container shapes.
	 */
	container?: {
		/**
		 * Whether this instance acts as a container. Default: `true` (specifying
		 * `container` at all opts in). Use a predicate for per-instance control.
		 */
		enabled?: boolean | ((data: ShapeData) => boolean);
		/**
		 * Whether children can be selected / resized individually. Default:
		 * `false` (group behavior — clicking a child selects the whole container).
		 * `true` gives frame behavior (clicking a child, or marquee over
		 * it, selects the child itself). Only consulted when the shape is an
		 * enabled container.
		 */
		selectableChildren?: boolean | ((data: ShapeData) => boolean);
		/**
		 * Whether a click picks this container over its **backdrop**: a shape drawn
		 * behind it whose bounds wholly enclose it (a board picture under a card
		 * slot). Default: `false` — a container with {@link selectableChildren} (a
		 * frame) is picked only where no other shape is hit, so a slot laid on a
		 * picture could never be clicked. Shapes that do not enclose it (a card
		 * lying partly under it) still win as before. Evaluate via
		 * {@link containerWinsOverBackdrop}.
		 */
		winsOverBackdrop?: boolean | ((data: ShapeData) => boolean);
		/**
		 * Whether a shape dropped/dragged fully inside this container is
		 * automatically attached as its child (`parentId` set), and detached when
		 * moved out. Default: `false` — containers like `group` (explicit) and
		 * `island` (proximity-based) manage membership themselves, so only
		 * containers that opt in (e.g. `frame`, or a custom card) auto-attach on
		 * overlap. Evaluate via {@link isContainerAutoAttach}.
		 */
		autoAttach?: boolean | ((data: ShapeData) => boolean);
		/**
		 * How much of a dropped shape must be inside this container for
		 * {@link autoAttach} to adopt it (and how far out it must go to be
		 * detached). Default: `"contain"` — the whole shape must be inside.
		 * `"center"` — the shape's center must be inside, so a container about the
		 * size of what it holds (a card slot, a seat) adopts a shape dropped
		 * roughly on it. Evaluate via {@link getContainerAttachHit}.
		 */
		attachHit?: ContainerAttachHit | ((data: ShapeData) => ContainerAttachHit);
		/**
		 * Which shapes {@link autoAttach} adopts into this container. Default:
		 * every shape the attacher considers attachable. Return `false` to let a
		 * shape pass through (e.g. a card slot that only takes cards). Also
		 * consulted for the drop-target highlight. Evaluate via
		 * {@link containerAccepts}.
		 */
		accepts?: (child: ShapeData, container: ShapeData) => boolean;
		/**
		 * Arrange the container's children (shapes referencing it via `parentId`).
		 * Invoked by the container plugin on attach/detach, container move/resize,
		 * and child add. Returns the patches to apply to each child. Omit for
		 * free positioning (no auto-layout).
		 */
		layout?: (ctx: {
			container: ShapeData;
			children: ShapeData[];
		}) => Array<{ id: string; patch: Partial<ShapeData> }>;
	};
	/**
	 * Child-side "attachable" behavior — the counterpart to {@link ShapeDefinition.container}.
	 * Whereas `container` opts a **parent** in to accepting/holding children, `attachable`
	 * opts this shape in as a **child** that sticks to and follows *any* shape it is dropped
	 * on, regardless of whether that target declared `container`. Use it for stamps, badges,
	 * reaction pins, or handwritten annotation widgets.
	 *
	 * Which behaviors are active mirrors the `container` split (see that field):
	 * - **`follow`** is native — `tool-helpers`/`tool-select` read it directly so this child
	 *   follows a dragged parent even when the parent is not a container. No extra plugin.
	 * - **`toAny` / `hitTest`** (auto-attach on drop) are driven by `createAttachablePlugin()`
	 *   from `@edv4h/usketch-plugin-container`; without it, declaring them has no effect (the
	 *   shape still renders and can be attached programmatically via `parentId`).
	 *
	 * Each sub-field accepts the same `boolean | (data) => boolean` predicate form as
	 * `container`. Evaluate via {@link isAttachable} / {@link isAttachableFollow} /
	 * {@link getAttachableHitTest} / {@link attachableAcceptsTarget}. Omit for shapes that
	 * never auto-attach. A shape may declare both `container` and `attachable`.
	 */
	attachable?: {
		/**
		 * Whether this shape attaches (sets its `parentId`) to a shape it is dropped on /
		 * overlaps. Default: `true` (specifying `attachable` opts in). Pass a predicate
		 * `(target) => boolean` to restrict eligible targets — e.g. exclude connectors or
		 * only stick to certain types. Evaluated per candidate target via
		 * {@link attachableAcceptsTarget}.
		 */
		toAny?: boolean | ((target: ShapeData) => boolean);
		/**
		 * Whether this child follows its parent's move even when the parent is not a
		 * container. Default: `true` (attaching without following is rarely useful). Use a
		 * predicate for per-instance control. Consumed natively by move-follow.
		 */
		follow?: boolean | ((data: ShapeData) => boolean);
		/**
		 * How the attach target is detected on drop. `"center"` (default) attaches when the
		 * child's center point lands inside a target's bounds ("drop it on and it sticks");
		 * `"contain"` requires the child to be fully contained by the target (like
		 * `container.autoAttach`).
		 */
		hitTest?: "center" | "contain";
	};
	/**
	 * Double-click on one of this shape's resize handles while it is the only
	 * selected shape (e.g. the text shape returns to auto width). Return `true`
	 * when handled — the select tool then skips starting a resize drag.
	 */
	onHandleDoubleClick?: (ctx: ToolContext, data: ShapeData, handle: ResizeHandle) => boolean;
	/** Shape-specific move logic (e.g. updating absolute point arrays). Default: update x/y only. */
	move?: (data: ShapeData, dx: number, dy: number) => Partial<ShapeData>;
	/**
	 * Shape-specific rigid-rotation logic (rotating absolute point arrays around
	 * `center` by `angleRad`), used when the shape is rotated as a container
	 * child. Shapes whose geometry is defined by absolute points (e.g. a
	 * connector's source/target/control points) implement this to rotate those
	 * points instead of receiving a baked `rotation` value — which would
	 * double-transform them. Default (unset): bake `rotation` + rotate the bbox
	 * center, the correct behavior for box-defined shapes.
	 */
	rotate?: (data: ShapeData, angleRad: number, center: Point) => Partial<ShapeData>;
	/**
	 * Called when a resize drag crosses the anchored edge and the bounding box
	 * flips (`axes.x` = horizontal flip, `axes.y` = vertical flip). The axes are
	 * in the shape's local (un-rotated) frame: for a rotated shape in a
	 * multi-selection the world axes are mapped to the nearest local axes. Return
	 * the fields to patch so orientation-bearing geometry follows the flip (e.g.
	 * an arrow reversing its direction). Default (unset): nothing besides bounds.
	 */
	flip?: (data: ShapeData, axes: { x: boolean; y: boolean }) => Partial<ShapeData>;
	/** Fit shape data to new bounding box (for multi-resize). Default: apply newBounds as-is. */
	applyBounds?: (data: ShapeData, newBounds: BoundingBox) => Partial<ShapeData>;
	/** Return GPU-renderable primitive data, or null to fall back to DOM rendering. */
	gpuPrimitive?: (data: ShapeData) => GpuPrimitive | null;
	/**
	 * Lightweight component used in LOD (zoomed-out) mode. If omitted, the DOM
	 * renderer falls back to a solid-fill rectangle using `shape.style.fill`.
	 */
	simplifiedComponent?: ComponentType<{ shape: ShapeData }>;
	/**
	 * Project this shape into a flat record for AI prompt embedding
	 * (ai-agent / ai-copilot). Return value is merged with core fields
	 * ({id, type, x, y, w, h}) by callers; values that are `undefined`,
	 * `null`, or `""` are dropped (zeros are kept), and non-finite numbers
	 * (NaN / Infinity) are dropped.
	 *
	 * Reserved keys: callers ignore `id` / `type` / `x` / `y` / `w` / `h` /
	 * `style` if a plugin returns them, so don't bother emitting them — the
	 * caller writes core fields itself and never lets a plugin override them.
	 *
	 * Conventions for cross-shape interop (followed by ai-agent and ai-copilot):
	 * - `text: string` — human-readable label/content. AI consumers may read
	 *   this from neighbouring shapes to build context (e.g. labels inside a
	 *   selected rectangle).
	 * - `pointCount: number` — vertex count for point-list shapes. Useful for
	 *   token-budget estimation.
	 *
	 * All other keys are shape-specific and have no cross-shape meaning.
	 *
	 * Plugins are responsible for keeping the returned values prompt-friendly:
	 * don't return base64 Data URLs, large arrays, or other payloads that
	 * could blow LLM token budgets — return summaries instead. The caller
	 * does NOT truncate, so a misbehaving plugin can degrade every prompt.
	 */
	serializeForAi?: (data: ShapeData, ctx?: ShapeSerializeContext) => Record<string, unknown>;
	/**
	 * Project this shape into a recognition-friendly form (e.g. handwriting
	 * stroke, image source for OCR). Used by ai-recognize. Returns `null` for
	 * shapes that aren't recognizable. Return value type is `unknown` so shape
	 * plugins don't import recognition-specific types — the caller (ai-recognize)
	 * narrows via type guards.
	 */
	serializeForRecognition?: (data: ShapeData, ctx?: ShapeSerializeContext) => unknown;
	/**
	 * Project this shape into a key/value map for the debug HUD shapes panel.
	 * Optimized for human readability — full values, descriptive keys, no
	 * token-budget compression (unlike `serializeForAi`). If omitted, the HUD
	 * falls back to listing top-level keys outside the core ShapeData set.
	 */
	debugFields?: (data: ShapeData) => Record<string, unknown>;
}

export interface ShapeRegistry {
	register(type: string, definition: ShapeDefinition): void;
	get(type: string): ShapeDefinition | undefined;
	getAll(): ReadonlyMap<string, ShapeDefinition>;
	/**
	 * Override a shape type's 3D (its `ShapeDefinition.view3d`) field by field, e.g. to
	 * stand every portal up. Later calls merge over earlier ones; returns the removal.
	 * Optional until the next major (a registry from an older core has none).
	 */
	configureView3d?(type: string, view3d: ShapeTypeView3d): () => void;
	/** A shape type's 3D: its definition's `view3d` with the overrides merged over it. */
	getView3d?(type: string): ShapeTypeView3d | undefined;
	/** Notified when a type's 3D override changes. */
	subscribeView3d?(listener: () => void): () => void;
}

// ── Tool System ──

export interface ToolDefinition {
	icon: () => ReactElement;
	/** Human-readable name (e.g. "Sticky note"). Lets a host resolve the active
	 *  tool's display via `app.tools.get(id)?.label` without its own id table. */
	label?: string;
	/** Framework-agnostic icon key; the host maps it to its own icon set. */
	iconKey?: string;
	/** Free-form display metadata (e.g. the current variant of a composite tool). */
	meta?: Record<string, unknown>;
	cursor?: string;
	shortcut?: string;
	order?: number;
	/**
	 * The tool works on a read-only page (it doesn't change the board: select, pan, a laser
	 * pointer…). On a read-only page the other tools aren't offered and can't be switched
	 * to. Default: false.
	 */
	readOnlySafe?: boolean;
	onActivate?: (ctx: ToolContext) => void;
	onDeactivate?: (ctx: ToolContext) => void;
	onPointerDown?: (ctx: ToolContext, event: CanvasPointerEvent) => void;
	onPointerMove?: (ctx: ToolContext, event: CanvasPointerEvent) => void;
	onPointerUp?: (ctx: ToolContext, event: CanvasPointerEvent) => void;
}

export interface ToolContext {
	store: BoardStore;
	shapes: ShapeRegistry;
	commands: CommandRegistry;
	events: EventBus;
}

export interface CanvasPointerEvent {
	worldPoint: Point;
	screenPoint: Point;
	shiftKey: boolean;
	ctrlKey: boolean;
	metaKey: boolean;
	altKey: boolean;
	button: number;
	/** The originating pointer's id (`PointerEvent.pointerId`). Optional so
	 *  non-DOM callers (tests, synthetic events) can omit it. Lets tools tell
	 *  primary from secondary pointers. */
	pointerId?: number;
	/** The originating pointer's device type. Optional; lets tools distinguish
	 *  touch/pen from mouse (palm rejection, pressure, ignoring secondary touches).
	 *  The known values are surfaced for autocomplete while still accepting the raw
	 *  DOM `PointerEvent.pointerType` string (which may be empty or vendor-specific). */
	pointerType?: "mouse" | "pen" | "touch" | (string & Record<never, never>);
}

export interface CanvasWheelEvent {
	screenPoint: Point;
	worldPoint: Point;
	/** Scroll amount in CSS pixels (line / page deltas are converted to pixels). */
	deltaX: number;
	/** Scroll amount in CSS pixels (line / page deltas are converted to pixels). */
	deltaY: number;
	ctrlKey: boolean;
	metaKey: boolean;
	shiftKey: boolean;
	/**
	 * The DOM event's original `deltaMode` (0 = pixel, 1 = line, 2 = page), before the
	 * deltas were converted to pixels. A line / page mode means a notched mouse wheel.
	 * Optional so hand-built events (tests, synthetic input) can leave it out.
	 */
	deltaMode?: number;
	/**
	 * The non-standard `WheelEvent.wheelDeltaX` / `wheelDeltaY` (Chrome, Safari, Edge),
	 * when the browser has them. A precise device (trackpad) reports `-3 × delta`; a
	 * mouse wheel reports multiples of 120. Used to tell a mouse from a trackpad.
	 */
	wheelDeltaX?: number;
	wheelDeltaY?: number;
}

export interface ToolRegistry {
	register(id: string, definition: ToolDefinition): void;
	get(id: string): ToolDefinition | undefined;
	getAll(): ReadonlyMap<string, ToolDefinition>;
	getOrdered(): readonly { id: string; definition: ToolDefinition }[];
}

// ── Command System ──

export interface Command {
	execute(): void;
	undo(): void;
}

export interface CommandRegistry {
	execute(command: Command): void;
	undo(): void;
	redo(): void;
	canUndo(): boolean;
	canRedo(): boolean;
	getHistorySize(): number;
	getCursor(): number;
}

// ── Shortcut System ──

/**
 * Optional metadata attached to a shortcut registration. Hosts can use it to
 * render a cheat-sheet / settings UI from {@link ShortcutRegistry.list}.
 */
export interface ShortcutMeta {
	/** Human-readable label (e.g. "Undo"). */
	label?: string;
	/** Grouping key (e.g. "history", "edit"). */
	category?: string;
	/**
	 * Stable {@link KeyBinding} id for this shortcut (the key a viewer's / host's
	 * rebinding is stored under). Defaults to `<pluginId>:shortcut:<combo>`.
	 */
	id?: string;
	/** Only fire while this returns true; see {@link KeyBindingSpec.when}. */
	when?: () => boolean;
	/** See {@link KeyBindingSpec.customizable}. */
	customizable?: boolean;
	/** See {@link KeyBindingSpec.enabled}. */
	enabled?: () => boolean;
	/** See {@link KeyBindingSpec.order}. */
	order?: number;
	/** Tie-break against other bindings on the same key; see {@link KeyBindingSpec.priority}. */
	priority?: number;
	/** See {@link KeyBindingSpec.keysFrom}. */
	keysFrom?: KeysFrom;
}

/** A single registered shortcut, as returned by {@link ShortcutRegistry.list}. */
export interface ShortcutEntry {
	/** The combo as originally registered (not normalized), for display. */
	combo: string;
	meta?: ShortcutMeta;
}

export interface ShortcutRegistry {
	/**
	 * Register a shortcut. `combo` is `"+"`-joined, order-independent, and
	 * case-insensitive; the `Mod` token is the platform accelerator (Cmd on
	 * macOS, Ctrl elsewhere). Returns an unregister function.
	 */
	register(combo: string, callback: () => void, meta?: ShortcutMeta): () => void;
	/** Dispatch a keydown to the winning `"press"` binding; see {@link Keymap.handleKeyDown}. */
	handleKeyDown(event: KeyboardEvent): boolean;
	/** All currently-registered shortcuts (for cheat-sheet / settings UIs). */
	list(): ShortcutEntry[];
}

// ── Keymap (key bindings + conflict detection) ──

/**
 * `"press"`: a discrete shortcut. `keys` are `"+"`-joined combos matched against
 * `KeyboardEvent.key` (`"Mod+Shift+Z"`, `"s"`, `"Space"`), and the keymap calls
 * `onPress` itself.
 *
 * `"hold"`: a key that acts while held (movement, camera height …). `keys` are
 * `KeyboardEvent.code`s (`"KeyW"`, `"ShiftLeft"`), layout-independent. The plugin keeps
 * its own keydown / keyup listeners; it reads its current keys with
 * {@link Keymap.getKeys} and asks {@link Keymap.claims} whether a keydown is its own.
 */
export type KeyBindingKind = "press" | "hold";

/**
 * Whose choice a binding's declared `keys` are:
 * - `"plugin"`: the plugin's suggestion. They do nothing until the host picks a
 *   {@link KeymapPreset} that takes suggestions, or assigns keys itself.
 * - `"host"`: the host asked for exactly these (it registered the binding, or passed the
 *   keys to the plugin as an option), so they are in effect without a preset.
 */
export type KeysFrom = "plugin" | "host";

/**
 * A ready-made set of keys a host can start from. Without one, no plugin operation has a
 * key: the host (or the viewer) assigns every key.
 */
export interface KeymapPreset {
	/** Stable id, e.g. to save which preset a viewer picked. */
	id: string;
	/** Human-readable name for a preset picker. */
	label?: string;
	/** Give bindings that `keys` doesn't list the keys their plugin suggests (default false). */
	suggested?: boolean;
	/** Keys by binding id (`null` = no key). */
	keys?: Readonly<Record<string, readonly string[] | null>>;
}

/** What a plugin declares for one bindable operation. */
export interface KeyBindingSpec {
	/**
	 * Stable id, `<pluginId>:<name>` by convention (e.g. `usketch-plugin-mode7:camera-down`).
	 * Rebindings are stored under it, so keep it the same across versions.
	 */
	id: string;
	/**
	 * Keys for the operation (combos for `"press"`, codes for `"hold"`). From a plugin they
	 * are a suggestion, not in effect by themselves; see {@link KeysFrom}. Empty = none.
	 */
	keys: readonly string[];
	/**
	 * Whose choice `keys` are. Default: `"plugin"` for a plugin's registration, `"host"` for
	 * the host's own. A plugin sets `"host"` for keys that came from its options.
	 */
	keysFrom?: KeysFrom;
	/** Default `"press"`. */
	kind?: KeyBindingKind;
	/** Human-readable name for settings UIs (e.g. "カメラを下げる"). */
	label?: string;
	/** Grouping key for settings UIs. */
	category?: string;
	/**
	 * Whether the binding acts right now (e.g. only while the 3D view is on). Bindings
	 * whose `when` is false step aside, so two plugins can share a key in different
	 * situations. A throwing `when` counts as false.
	 */
	when?: () => boolean;
	/**
	 * When several bindings on the same key act at once, a higher priority goes first
	 * (default 0). Below that, the {@link KeyConflictPolicy} decides.
	 */
	priority?: number;
	/**
	 * `"press"` only: run when this binding wins a keydown. Leave it out for a binding
	 * that is only listed (shown in settings / cheat sheets and checked for overlaps)
	 * while something else handles the key — e.g. paste, which the browser's `paste`
	 * event carries.
	 */
	onPress?: (event: KeyboardEvent) => void;
	/** Whether viewers may rebind it (default true). False keeps its {@link KeyBinding.defaultKeys}. */
	customizable?: boolean;
	/**
	 * Whether the operation can run right now, for settings / cheat-sheet UIs to grey it
	 * out (e.g. undo with an empty history). Unlike `when`, it does not change who gets
	 * the key.
	 */
	enabled?: () => boolean;
	/** Sort key within its category for settings UIs (lower first). */
	order?: number;
}

/** A registered binding, as settings / conflict UIs see it. */
export interface KeyBinding {
	id: string;
	/** The plugin that registered it; undefined when the host / core did. */
	pluginId?: string;
	kind: KeyBindingKind;
	label?: string;
	category?: string;
	priority: number;
	/** The keys before the viewer's rebinding (the host's and the preset's; empty without them). */
	defaultKeys: readonly string[];
	/** The keys declared at registration ({@link KeyBindingSpec.keys}), in effect or not. */
	suggestedKeys: readonly string[];
	/** The keys in effect. */
	keys: readonly string[];
	/** Whether the viewer rebound (or unbound) it. */
	overridden: boolean;
	/** Whether viewers may rebind it. */
	customizable: boolean;
	/** {@link KeyBindingSpec.enabled} at the time of this snapshot (true when absent). */
	enabled: boolean;
	order?: number;
	/** Whether it has an `onPress` (false = listed only). */
	handled: boolean;
}

/**
 * Two or more bindings on the same physical key. `bindings` are in the current
 * {@link KeyConflictPolicy}'s order: under `"first"` / `"last"`, the first one gets the
 * key when all of them act at once. Whether they can act at once depends on their
 * `when`, which is only known at runtime, so this lists every overlap.
 */
export interface KeyConflict {
	/** Normalized key (`"s"`, `"shift"`, `"ctrl+z"`, `"space"`). */
	key: string;
	bindings: KeyBinding[];
}

/**
 * Who gets a keydown that several active bindings (their `when` holds) match.
 *
 * - `"first"` (default): one binding — the highest `priority`, then the plugin listed
 *   first in `createApp({ plugins })` (host / core registrations come before every
 *   plugin), then the earliest registration.
 * - `"last"`: one binding — the highest `priority`, then the plugin listed last (so a
 *   later plugin overrides an earlier one, and plugins override host / core), then the
 *   latest registration.
 * - `"all"`: every one of them (in `"first"` order). `"hold"` bindings all claim the key.
 * - a function: gets the candidates in `"first"` order and returns the ones that act
 *   (any subset, in the order `"press"` callbacks should run; `[]` = none). If it
 *   throws, the first candidate acts.
 */
/**
 * The host's say over every keydown: return false to keep `binding` from acting on it
 * (e.g. while a settings dialog is open, while a shape is being edited inline, or to
 * allow only some bindings in a restricted UI mode). Applies to `"hold"` bindings too
 * (their `claims` turn false). A throwing gate blocks the key.
 */
export type KeyGate = (binding: KeyBinding, event: KeyboardEvent) => boolean;

export type KeyConflictPolicy =
	| "first"
	| "last"
	| "all"
	| ((candidates: readonly KeyBinding[], event: KeyboardEvent) => readonly KeyBinding[]);

/**
 * Every key binding in the app (shortcuts, tool shortcuts and held keys), with the
 * viewer's / host's rebindings and overlap detection. `ctx.keymap` attributes
 * registrations to the calling plugin. {@link ShortcutRegistry.register} and
 * {@link ToolDefinition.shortcut} register here too.
 */
export interface Keymap {
	register(spec: KeyBindingSpec): () => void;
	get(id: string): KeyBinding | undefined;
	/** The keys in effect for `id` (empty when unbound or unknown). */
	getKeys(id: string): readonly string[];
	getAll(): KeyBinding[];
	getConflicts(): KeyConflict[];
	/** The first binding that gets this keydown now under the conflict policy, if any. */
	resolve(event: KeyboardEvent): KeyBinding | undefined;
	/** Every binding that gets this keydown now under the conflict policy, in run order. */
	resolveAll(event: KeyboardEvent): KeyBinding[];
	/** Whether `id` gets this keydown (for `"hold"` listeners, before acting on a key). */
	claims(id: string, event: KeyboardEvent): boolean;
	/**
	 * Run the `"press"` bindings that get this keydown (and `preventDefault`). Returns
	 * false when none does — no match, or only `"hold"` bindings (their plugins handle it).
	 */
	handleKeyDown(event: KeyboardEvent): boolean;
	/** The current {@link KeyConflictPolicy}. */
	getConflictPolicy(): KeyConflictPolicy;
	/** Switch the {@link KeyConflictPolicy} (takes effect on the next keydown; notifies subscribers). */
	setConflictPolicy(policy: KeyConflictPolicy): void;
	/** The host's {@link KeyGate}, if any. */
	getGate(): KeyGate | null;
	/** Set (or clear with `null`) the host's {@link KeyGate}. */
	setGate(gate: KeyGate | null): void;
	/** The {@link KeymapPreset} in use, if any. */
	getPreset(): KeymapPreset | null;
	/**
	 * Switch the {@link KeymapPreset} (`null` = none). Only `defaultKeys` change: the host's
	 * fixed keys and the viewer's rebindings stay on top. Notifies subscribers.
	 */
	setPreset(preset: KeymapPreset | null): void;
	/**
	 * The key a combo (`"press"`) or `KeyboardEvent.code` (`"hold"`) stands for, as
	 * {@link KeyConflict.key} names it under this keymap's `Mod` mode and platform
	 * (e.g. to tell whether a key a viewer is about to bind is already taken).
	 */
	normalizeKey(key: string, kind?: KeyBindingKind): string;
	/**
	 * Rebind `id` for this viewer (`null` = unbind). Kept even before the binding is
	 * registered, so saved settings can be applied at startup.
	 */
	setKeys(id: string, keys: readonly string[] | null): void;
	/** Drop the viewer's rebinding of `id` (all of them when omitted). */
	resetKeys(id?: string): void;
	/** The viewer's rebindings by id (`null` = unbound), e.g. to persist them. */
	getOverrides(): Readonly<Record<string, readonly string[] | null>>;
	/** Replace all of the viewer's rebindings at once (one notification), e.g. when loading them. */
	setOverrides(overrides: Readonly<Record<string, readonly string[] | null>>): void;
	/** Called after any registration or rebinding. */
	subscribe(listener: () => void): () => void;
}

// ── Action System ──

/**
 * A single input to a {@link PluginAction}. A generic UI (e.g. the control HUD)
 * renders an appropriate control per `type` and passes the collected value to
 * `run` under `name`.
 */
export interface ActionParam {
	name: string;
	label?: string;
	type: "string" | "number" | "boolean" | "color" | "enum";
	/** For `type: "enum"` — the selectable options. */
	options?: { value: string; label: string }[];
	/** Initial value shown by the control. */
	default?: string | number | boolean;
	/** For `type: "number"`. */
	min?: number;
	max?: number;
	step?: number;
}

/**
 * A declarative, invokable plugin operation. Plugins register these via
 * {@link ActionRegistry} so a generic control surface (the Debug/Control HUD,
 * and optionally a command palette) can list and invoke them without any
 * plugin-specific UI. `run` typically closes over the plugin's `setup` context.
 */
export interface PluginAction {
	/** Unique id (namespaced, e.g. `freedraw:set-color`). */
	id: string;
	/** Human-readable label for the control. */
	label: string;
	/** Optional grouping key for the UI (e.g. "Freedraw", "Card"). */
	group?: string;
	/** Optional icon component. */
	icon?: () => ReactElement;
	/** Sort order within a group. Lower first. */
	order?: number;
	/** Inputs the action takes; omit for a parameterless button. */
	params?: ActionParam[];
	/** Perform the operation. `args` holds collected {@link ActionParam} values by `name`. */
	run(args: Record<string, unknown>): void | Promise<void>;
	/** Toggle-like state for the UI to reflect (e.g. eraser on). */
	isActive?(): boolean;
	/** Whether the action can currently run (e.g. requires a selection). Default: enabled. */
	isEnabled?(): boolean;
	/**
	 * The permission needed to see and run this action (e.g. `"page.edit"`). The HUD hides
	 * it when `app.permissions.can(requires)` is false. Omit for an action anyone may use.
	 */
	requires?: Permission;
}

/**
 * Registry of {@link PluginAction}s. Mirrors {@link ToolRegistry}'s enumerable
 * `getAll()`/`getOrdered()` shape so a generic UI can list actions, plus
 * `subscribe` so the UI re-renders when plugins register/unregister at runtime.
 */
export interface ActionRegistry {
	register(action: PluginAction): () => void;
	unregister(id: string): void;
	get(id: string): PluginAction | undefined;
	getAll(): ReadonlyMap<string, PluginAction>;
	/**
	 * Actions sorted by `group` then `order` then registration order. `pluginId`
	 * is the id of the plugin that registered the action (stamped automatically
	 * by the app when the plugin's scoped context registers it), or `undefined`
	 * if registered outside a plugin scope. Lets a control surface group actions
	 * by owning plugin rather than the free-text `group`.
	 */
	getOrdered(): readonly { id: string; pluginId: string | undefined; action: PluginAction }[];
	subscribe(listener: () => void): () => void;
}

// ── HUD contribution registry (declarative plugin controls surfaced by the Debug/Control HUD) ──

/**
 * A live, two-way settings group a plugin contributes to the control HUD. Unlike
 * {@link PluginAction} params (which collect input then `run`), these `fields`
 * are bound to live state via `get`/`set` and re-render on `subscribe`, so a
 * control (e.g. a slider) reflects the current value and applies edits immediately.
 */
export interface HudSettingsDescriptor {
	/** Unique id (namespaced, e.g. `viewport-lod:settings`). */
	id: string;
	/** Optional heading for this settings group. */
	label?: string;
	/** Sort order within the owning plugin's section. Lower first. */
	order?: number;
	/** The editable fields. Reuses {@link ActionParam}'s type/options/min/max/step. */
	fields: ActionParam[];
	/** Current live value of `field.name`. */
	get(name: string): unknown;
	/** Apply a new value for `field.name`. */
	set(name: string, value: unknown): void;
	/** Subscribe to external changes so the control re-reads `get`. Returns an unsubscribe fn. */
	subscribe(listener: () => void): () => void;
	/** The permission needed to see these settings; the HUD hides them without it. */
	requires?: Permission;
}

/** An arbitrary React panel a plugin contributes to the HUD (telemetry / bespoke UI). */
export interface HudPanel {
	id: string;
	title?: string;
	/** Sort order within the owning plugin's section. Lower first. */
	order?: number;
	render(): ReactElement | null;
	/** The permission needed to see this panel; the HUD hides it without it. */
	requires?: Permission;
	/**
	 * Where the HUD shows the panel. `"dock"` (default): inside the owning plugin's section of
	 * the controls dock. `"side"`: a tab of the HUD's side panel — for something people keep open
	 * while they work (comments, chat, AI chat…). Open one with `hud.openSidePanel(id)`.
	 */
	placement?: "dock" | "side";
	/** Icon for the side panel's tab (`placement: "side"`). */
	icon?: () => ReactElement;
}

/** What a {@link HudStatus} says right now. */
export interface HudStatusValue {
	text: string;
	/** Colour of the pill. Default `"info"`. */
	tone?: "info" | "success" | "warning" | "danger";
	/** One button next to the text, e.g. "stop following". */
	action?: { label: string; run(): void };
}

/**
 * A small piece of state the HUD shows in its status bar (bottom of the screen), even while
 * the rest of the HUD is closed: "connecting…", "following Alice", "recording", the Vim mode…
 * Declarative like {@link HudSettingsDescriptor}: the HUD owns the look, the plugin says what
 * to show. `get` returns null while there is nothing to say.
 */
export interface HudStatus {
	id: string;
	/** Sort order in the status bar. Lower first. */
	order?: number;
	get(): HudStatusValue | null;
	/** Call the listener when `get` would return something else. Returns an unsubscribe fn. */
	subscribe(listener: () => void): () => void;
	/** The permission needed to see this status. */
	requires?: Permission;
}

/**
 * Registry a plugin uses to contribute declarative HUD content beyond
 * {@link PluginAction}s: live {@link HudSettingsDescriptor}s and custom
 * {@link HudPanel}s. Entries are auto-attributed to the registering plugin
 * (`pluginId`) so the HUD can render them under that plugin's section.
 */
export interface HudRegistry {
	registerSettings(descriptor: HudSettingsDescriptor): () => void;
	registerPanel(panel: HudPanel): () => void;
	getSettings(): readonly { pluginId: string | undefined; descriptor: HudSettingsDescriptor }[];
	getPanels(): readonly { pluginId: string | undefined; panel: HudPanel }[];
	subscribe(listener: () => void): () => void;
	/**
	 * Show a {@link HudStatus} in the status bar. Optional until the next major (an older
	 * core has none): call it as `ctx.hud.registerStatus?.(status)`.
	 */
	registerStatus?(status: HudStatus): () => void;
	getStatuses?(): readonly { pluginId: string | undefined; status: HudStatus }[];
	/** Open the side panel (`placement: "side"`) with this id; unknown ids are ignored. */
	openSidePanel?(id: string): void;
	/** Open it if closed, close it if open. */
	toggleSidePanel?(id: string): void;
	closeSidePanel?(): void;
	/** The open side panel's id, or null. Changes notify `subscribe`. */
	getOpenSidePanel?(): string | null;
}

/** Read-only view of the active plugins (id + name), for UIs that group by plugin. */
export interface PluginInfoRegistry {
	getAll(): readonly { id: string; name: string }[];
}

// ── Event Bus ──

/**
 * コアイベントの型マップ。
 * プラグインは独自イベントを自由に emit/on できる（string フォールバック）。
 * 既知イベントはここに追加することで型安全な emit/on が可能になる。
 */
export interface CoreEventMap {
	"canvas:pointerdown": { worldX: number; worldY: number };
	"canvas:pointermove": { worldX: number; worldY: number };
	"canvas:pointerup": { worldX: number; worldY: number };
	"layers:changed": Record<string, never>;
	"filter:changed": { predicate: ((shape: ShapeData) => boolean) | null; config: unknown };
	"time-travel:enter": { shapes: Map<string, ShapeData> };
	"time-travel:exit": Record<string, never>;
	"shapes:move-end": { shapeIds: string[] };
	/** The select tool was pressed on a shape. Listeners count double clicks themselves. */
	"shape:clicked": { shapeId: string };
	"snap:configure": { enabled: boolean };
	"partition:request": { partitions: string[] };
	"canvas:drop": { files: FileList; worldPoint: Point; screenPoint: Point };
}

export interface EventBus {
	on<K extends keyof CoreEventMap>(event: K, handler: (data: CoreEventMap[K]) => void): () => void;
	on<T = unknown>(event: string, handler: (data: T) => void): () => void;
	emit<K extends keyof CoreEventMap>(event: K, data: CoreEventMap[K]): void;
	emit<T = unknown>(event: string, data: T): void;
	/**
	 * Suspend event delivery. `emit()` becomes a no-op until every outstanding
	 * `pause()` has been matched by a `resume()` — calls are ref-counted, so
	 * independent callers can nest safely (the bus stays paused as long as any
	 * caller still holds a pause). Subscription via `on()` (and unsubscription
	 * via the function it returns) keeps working; handlers registered while
	 * paused will receive events emitted after the final `resume()`. Each
	 * `pause()` MUST be paired with exactly one `resume()` — leaking a `pause()`
	 * will silently drop every subsequent event in the app.
	 */
	pause(): void;
	/** Decrement the pause counter; resumes delivery once it reaches zero. */
	resume(): void;
	isPaused(): boolean;
}

// ── Transient System ──

export interface TransientObject {
	id: string;
	type: string;
	sourceUserId: string;
	position: Point;
	data: Record<string, unknown>;
	ttl?: number;
	createdAt: number;
}

export interface TransientRenderer {
	render: (obj: TransientObject, ctx: LayerRenderContext) => ReactElement;
}

export interface TransientRegistry {
	registerType(type: string, renderer: TransientRenderer): void;
	getRenderer(type: string): TransientRenderer | undefined;
	emit(obj: TransientObject): void;
	dismiss(id: string): void;
	getAll(): ReadonlyMap<string, TransientObject>;
	subscribe(listener: () => void): () => void;
}

// ── Store ──

/**
 * 単一シェイプ変更の前後スナップショット。`shape:updated` で配信され、
 * 追従系（親の移動に子を追従させる等）が自前で前回位置を保持しなくても
 * `after - before` の差分を直接得られるようにする。
 */
export interface ShapeChange {
	id: string;
	before: ShapeData;
	after: ShapeData;
}

/**
 * `store.onMutation` で配信されるイベント。`store` が発行する**閉じた**判別ユニオンで、
 * `event.type` で絞り込むと `payload` が正しく型付けされる（オープンな文字列フォールバックは
 * 持たない — それを混ぜると `"shape:updated"` も `string` に代入可能なため narrowing が
 * 効かなくなる）。
 *
 * シェイプ系の `payload` は `ids: string[]` に正規化（単一変更でも長さ1）。後方互換のため
 * `id` も併載。`shape:updated` は `before` / `after` を持ち、追従系が自前で前回位置を保持
 * しなくても差分を取れる。
 */
export type StoreEvent =
	| { type: "shape:added"; payload: { id: string; ids: string[] } }
	| {
			type: "shape:removed";
			payload: {
				id: string;
				ids: string[];
				/**
				 * `true` when the shape was removed for good ({@link BoardStore.removeShapePermanently}):
				 * the id is recorded and the shape won't come back. Fired the same way on the client that
				 * removed it and on the ones that hear of it through sync.
				 */
				permanent?: true;
				/** The shape just before it went. Set on permanent removals when it was on the board. */
				shape?: ShapeData;
			};
	  }
	| { type: "shape:updated"; payload: ShapeChange & { ids: string[] } }
	| { type: "selection:changed"; payload?: { ids: string[] } }
	| { type: "tool:changed"; payload: { id: string } }
	| { type: "default-tool:changed"; payload: { id: string } }
	| { type: "shapes:z-index-initialized"; payload: { count: number } }
	| { type: "viewport:changed"; payload?: undefined }
	| { type: "style:changed"; payload?: undefined }
	| { type: "read-only:changed"; payload: { readOnly: boolean } };

/** {@link StoreEvent} の `type` リテラル。store の `notifyMutation` で使用。 */
export type StoreEventType = StoreEvent["type"];

/**
 * Default behaviour for programmatic (logic-driven) viewport moves — smooth
 * animation, on by default. Continuous interactions (wheel-zoom, drag-pan,
 * minimap-drag) bypass this and stay instant.
 */
export interface ViewportAnimationConfig {
	/** Animate programmatic viewport moves. Default `true`. */
	enabled: boolean;
	/** Tween duration in ms. Default `350`. */
	durationMs: number;
	/** Easing over normalized time `t∈[0,1]`. Default ease-in-out-cubic. */
	easing: (t: number) => number;
}

/** Per-call overrides for {@link BoardStore.animateViewportTo}. */
export interface ViewportAnimationOptions {
	durationMs?: number;
	easing?: (t: number) => number;
	/** Force instant (`false`) or animated (`true`); omit to use the config default. */
	animate?: boolean;
	/**
	 * Screen point the move swings about (e.g. the screen's centre). Each frame keeps
	 * the world point under it moving straight from where it starts to where it ends,
	 * so a move that also turns the camera doesn't sweep the board off screen. Omit
	 * for a plain straight tween of the viewport's numbers.
	 */
	pivot?: Point;
}

/**
 * Maps a proposed viewport to an allowed one. Applied on every viewport commit
 * (see {@link BoardStore.setViewportConstraint}). Must be pure and cheap — it runs
 * per pan/zoom frame. Return the input unchanged to allow it as-is.
 */
export type ViewportConstraint = (viewport: Viewport) => Viewport;

export interface BoardStore {
	getShapes(): ReadonlyMap<string, ShapeData>;
	/** Return shapes sorted by zIndex (ascending = back to front). Cached internally. */
	getShapesSorted(): readonly ShapeData[];
	getShape(id: string): ShapeData | undefined;
	addShape(shape: ShapeData): void;
	/** `id` is fixed by the first argument and cannot be changed via `updates`. */
	updateShape(id: string, updates: Partial<Omit<ShapeData, "id">>): void;
	deleteShape(id: string): void;
	/** Assign zIndex to any shapes that don't have one (used after bulk load). */
	ensureZIndex(): void;

	getSelection(): ReadonlySet<string>;
	setSelection(ids: string[]): void;
	addToSelection(id: string): void;
	removeFromSelection(id: string): void;
	clearSelection(): void;

	/**
	 * Id of the shape currently hovered (cursor over it), or `null`. A UI signal
	 * owned by the store (like {@link getSelection}) so overlays and custom
	 * selection foregrounds can react to hover via {@link subscribe} +
	 * {@link LayerRenderContext.hoveredShapeId}. Set by the active tool (the
	 * select tool tracks it on pointer move); tools that don't track hover leave
	 * it `null`.
	 */
	getHoveredShapeId(): string | null;
	setHoveredShapeId(id: string | null): void;

	getActiveToolId(): string;
	setActiveToolId(id: string): void;
	getDefaultToolId(): string;
	setDefaultToolId(id: string): void;
	resetToDefaultTool(): void;

	getViewport(): Viewport;
	/** Set the viewport instantly. Cancels any in-flight viewport animation. */
	setViewport(viewport: Viewport): void;
	panBy(dx: number, dy: number): void;
	zoomTo(zoom: number, center: Point): void;
	/**
	 * Turn the camera to `deg` (degrees, clockwise-positive; see {@link Viewport.rotation})
	 * about screen point `center` — the world point under `center` stays fixed.
	 * Instant by default (safe to call every frame, e.g. from a follow camera);
	 * pass `{ animate: true }` to tween the short way round.
	 */
	rotateTo(deg: number, center: Point, opts?: ViewportAnimationOptions): void;
	/**
	 * Install a viewport constraint (or `null` to clear). It is applied inside the
	 * single viewport-commit path, so EVERY change — {@link setViewport},
	 * {@link panBy}, {@link zoomTo}, {@link animateViewportTo} — is passed through
	 * it and the stored viewport can never violate it (no fighting an after-the-fact
	 * clamp). Setting one immediately re-commits the current viewport through it.
	 * Only one constraint is active at a time; setting replaces the previous.
	 */
	setViewportConstraint(constraint: ViewportConstraint | null): void;
	/** The active viewport constraint, or `null`. */
	getViewportConstraint(): ViewportConstraint | null;
	/**
	 * Smoothly tween the viewport to `target` (the default for logic-driven
	 * jumps/zoom). Falls back to an instant set when animation is disabled,
	 * `prefers-reduced-motion` is set, no rAF is available (tests/SSR), or
	 * `opts.animate === false`. A new call or any instant move cancels the
	 * previous animation.
	 */
	animateViewportTo(target: Viewport, opts?: ViewportAnimationOptions): void;
	/** Current viewport-animation config (defaults: enabled, 350ms, ease-in-out-cubic). */
	getViewportAnimation(): ViewportAnimationConfig;
	/** Update the viewport-animation config (partial merge). */
	setViewportAnimation(config: Partial<ViewportAnimationConfig>): void;
	/**
	 * Center the viewport so that `bounds` fits within a rectangle of
	 * `viewportSize` (in CSS pixels), leaving `padding` pixels on each side.
	 * `bounds` is in world coordinates. Animates by default (see
	 * {@link animateViewportTo}); pass `{ animate: false }` for an instant fit.
	 */
	fitToBounds(
		bounds: BoundingBox,
		viewportSize: { width: number; height: number },
		padding?: number,
		opts?: ViewportAnimationOptions,
	): void;

	getStyleSettings(): ShapeStyle;
	setStyleSettings(style: Partial<ShapeStyle>): void;

	/** Return shape IDs whose bounds intersect the given world-space viewport. */
	getVisibleShapeIds(viewportBounds: BoundingBox): string[];

	subscribe(listener: () => void): () => void;
	onMutation(listener: (event: StoreEvent) => void): () => void;

	/**
	 * The viewer's 3D view: the camera and how far the view is risen (`amount`, 0 = the
	 * flat board). Per viewer like the viewport, never synced. Its heading is the
	 * viewport's `rotation`. Optional until the next major; read it through
	 * `view3dCellOf(store)`, which is `null` on a store without it.
	 */
	getView3d?(): View3dState;
	/**
	 * Whether the viewer may only look (read-only page): {@link addShape},
	 * {@link updateShape}, {@link deleteShape} and {@link ensureZIndex} do nothing,
	 * except inside {@link applyExternal}. Optional until the next major; read it through
	 * `isReadOnly(store)`.
	 */
	isReadOnly?(): boolean;
	/** Make the store read-only or writable again (`createApp` does this from the permissions). */
	setReadOnly?(readOnly: boolean): void;
	/**
	 * Run changes that aren't the viewer's own — another person's edit arriving through
	 * sync, the saved document loading — so they go through on a read-only store too.
	 * Call it through `applyExternal(store, fn)`.
	 */
	applyExternal?<T>(fn: () => T): T;
	/**
	 * Remove a shape for good and record its id, so it never comes back: later
	 * {@link addShape} / {@link updateShape} calls for that id do nothing — an old command's
	 * `undo()`, a restored version, another plugin's write, or the same shape arriving
	 * through sync. Not a command, so it isn't added to undo.
	 *
	 * With `expectedType`, a shape of another type is left alone and `false` is returned
	 * (so an ordinary shape isn't removed by mistake). The id is recorded even when no
	 * such shape is on the board (sync may bring the record before the shape).
	 * Returns `true` when the id was newly recorded; `false` when read-only, the type
	 * doesn't match, or the id was already recorded.
	 *
	 * Fires `shape:removed` with `permanent: true` and the removed `shape`. Optional
	 * until the next major; call it through `removeShapePermanently(store, id)`.
	 */
	removeShapePermanently?(id: string, opts?: { expectedType?: string }): boolean;
	/** Whether {@link removeShapePermanently} recorded this id. Read it through `isPermanentlyRemoved(store, id)`. */
	isPermanentlyRemoved?(id: string): boolean;
	/** Every id {@link removeShapePermanently} recorded. */
	getPermanentlyRemovedIds?(): ReadonlySet<string>;
	/** Change the 3D view (camera fields merged and clamped, amount clamped to 0…1). */
	setView3d?(patch: View3dPatch): void;
	/**
	 * Told when the 3D view changes. Separate from {@link subscribe}: a follower moves the
	 * camera height every frame, which shouldn't wake every store listener.
	 */
	subscribeView3d?(listener: () => void): () => void;
}

// ── Markdown → Shape conversion ──

/**
 * A parsed Markdown (mdast) node handed to converters. Loosely typed so
 * `@edv4h/usketch-shared` needn't depend on mdast; converters narrow by `type`.
 */
export interface MarkdownNode {
	type: string;
	/** Source offsets (mdast `position`) — use with the source to slice raw text. */
	position?: {
		start: { offset?: number };
		end: { offset?: number };
	};
	children?: MarkdownNode[];
	[key: string]: unknown;
}

/**
 * A shape to create from a Markdown node, minus engine-managed fields
 * (`id`/`x`/`y`/`zIndex` are assigned by the orchestrator during layout).
 * Carries the target `type` plus that shape's intrinsic fields (e.g. `text`,
 * `fontSize`, or `meta`).
 */
export interface MarkdownShapeSpec {
	type: string;
	/**
	 * Absolute id/position — set by self-laying-out converters (e.g. a mermaid
	 * flowchart emitting interconnected nodes). When omitted the orchestrator
	 * assigns an id and stacks the shape in the current vertical slot.
	 */
	id?: string;
	x?: number;
	y?: number;
	width?: number;
	height?: number;
	style?: Partial<ShapeStyle>;
	meta?: Record<string, unknown>;
	[key: string]: unknown;
}

export interface MarkdownConverterContext {
	/** The full original Markdown source (slice with `node.position` offsets). */
	source: string;
	shapes: ShapeRegistry;
	/**
	 * Top-left of the current layout slot. Self-laying-out converters position
	 * their shapes (and any connector endpoints) absolutely from here; simple
	 * single-shape converters can ignore it and let the orchestrator place them.
	 */
	origin: { x: number; y: number };
}

export interface MarkdownConverter {
	id: string;
	/** mdast node types this handles (e.g. `["heading","paragraph"]`). */
	nodeTypes?: string[];
	/** Extra predicate, ANDed with `nodeTypes` when both are given. */
	match?: (node: MarkdownNode) => boolean;
	/** Higher wins; ties resolve to the most-recently-registered. Default 0. */
	order?: number;
	convert(node: MarkdownNode, ctx: MarkdownConverterContext): MarkdownShapeSpec[];
}

export interface MarkdownConverterRegistry {
	/** Register a converter (re-registering an `id` replaces + bumps it). Returns an unsubscribe. */
	register(converter: MarkdownConverter): () => void;
	unregister(id: string): void;
	/** Best converter for a node (type/match filter → highest order → last), or undefined. */
	resolve(node: MarkdownNode): MarkdownConverter | undefined;
	/** All registered converters (insertion order). */
	getAll(): readonly MarkdownConverter[];
}

/**
 * Generic, string-keyed slot for plugin-provided services — the extension point
 * for capabilities the engine kernel doesn't itself use but that one plugin
 * exposes for others to consume. It's an IoC rendezvous by key: a consumer need
 * not import the provider's package. It is a synchronous map, not a lifecycle —
 * a consumer that reads a service during its own `setup()` must be registered
 * *after* the providing plugin (or tolerate the service being absent). A
 * providing plugin owns the service's lifetime. Prefer a typed accessor exported
 * alongside the key (e.g. `getMarkdownConverters(ctx)`) over `get` with an
 * inline type.
 */
export interface ServiceRegistry {
	/** Provide a service under `key`; re-providing replaces. Returns an unprovide fn. */
	provide<T>(key: string, service: T): () => void;
	/** The service provided under `key`, or undefined if none is registered. */
	get<T>(key: string): T | undefined;
	/** Whether a service is currently provided under `key`. */
	has(key: string): boolean;
}

// ── Plugin ──

export interface PluginContext {
	store: BoardStore;
	layers: LayerManager;
	tools: ToolRegistry;
	shapes: ShapeRegistry;
	commands: CommandRegistry;
	shortcuts: ShortcutRegistry;
	/** All key bindings + conflict detection; see {@link Keymap}. */
	keymap: Keymap;
	events: EventBus;
	transient: TransientRegistry;
	lod: LodController;
	ui: UiRegistry;
	externalContent: ExternalContentRegistry;
	/** Declarative, enumerable plugin operations surfaced by the control HUD. */
	actions: ActionRegistry;
	/**
	 * Contribute live settings + custom panels to the Debug/Control HUD. Entries
	 * are auto-attributed to this plugin. See {@link HudRegistry}.
	 */
	hud: HudRegistry;
	/** Read-only list of active plugins (id + name); e.g. to group HUD controls by plugin. */
	plugins: PluginInfoRegistry;
	/**
	 * String-keyed registry for plugin-provided services (IoC). Feature-specific
	 * registries — e.g. the Markdown-converter registry — live here rather than
	 * as dedicated kernel fields, so the core contract stays free of single-
	 * feature concerns. See {@link ServiceRegistry}.
	 */
	services: ServiceRegistry;
	/**
	 * The board's height: ground and solid providers, and the heights things stand at
	 * (see `BoardHeightApi`). The same object as `boardHeight(ctx.services)`, which a
	 * plugin uses until the next major (a context from an older core has no `height`).
	 */
	height?: BoardHeightApi;
	/**
	 * What the viewer may do (`can("page.edit")` …), answered by whatever permission system the
	 * host connects (see `PermissionProvider`). Allows everything when the host passes none.
	 * Optional until the next major (a context from an older core has no `permissions`):
	 * read it through `permissionsOf(ctx)`.
	 */
	permissions?: PermissionProvider;
}

/**
 * Cleanup function returned from {@link UsketchPlugin.setup}.
 *
 * Called by `createApp().destroy()` (and as part of setup-rollback when a later
 * plugin throws). May be sync or async — `destroy()` itself stays sync and any
 * async teardown is fire-and-forget with errors logged.
 */
export type PluginTeardown = () => void | Promise<void>;

export interface UsketchPlugin {
	readonly id: string;
	readonly name: string;
	/**
	 * Initialize the plugin. Return a teardown function to release resources
	 * when the app is destroyed; return `void` (or omit a return) if the plugin
	 * has nothing to clean up.
	 *
	 * The previous `plugin.teardown` property has been removed: stashing the
	 * cleanup on `this` is unsafe under React StrictMode (a second `setup` call
	 * silently overwrites the first plugin instance's teardown closure). Always
	 * return the cleanup from setup instead — each `createApp` call owns its
	 * own closure.
	 */
	// biome-ignore lint/suspicious/noConfusingVoidType: setup はティアダウン関数 or 何も返さない(void)を許容する意図的な union
	setup(ctx: PluginContext): PluginTeardown | void | Promise<PluginTeardown | void>;
}

import type { ArrowHead, LineStyle } from "@edv4h/usketch-shape-utils";
import {
	aabbHitTest,
	createEditableTextController,
	createResize,
	ellipseHitTest,
	getBounds,
	pointInPolygon,
} from "@edv4h/usketch-shape-utils";
import {
	type CanvasPointerEvent,
	type GpuPrimitive,
	generateId,
	PERMISSIONS,
	type PluginContext,
	SHAPE_VIEW_3D_MODES,
	type ShapeData,
	type ToolContext,
	type UsketchPlugin,
	withRotation,
} from "@edv4h/usketch-shared";
import { createAddShapeCommand } from "@edv4h/usketch-store";
import { getDrawDragPatch, isDrawnShapeKept } from "./draw-drag.js";
import { ellipseGpuPrimitive, rectGpuPrimitive, roundedRectGpuPrimitive } from "./gpu.js";
import { LABELABLE_TYPES, withLabel } from "./label.js";
import { createLineEndHandleProvider } from "./line-handles.js";
import { selectedLineIds, setLineArrowHead, setLineStyle } from "./line-ops.js";
import { basicLineService, createBasicLineApi } from "./line-service.js";
import { BASIC_SHAPE_SUBTYPES } from "./registry.js";
import { flipArrow, getArrowPoints, renderArrow } from "./shapes/arrow.js";
import { getDiamondPoints, renderDiamond } from "./shapes/diamond.js";
import { renderEllipse } from "./shapes/ellipse.js";
import { flipLine, hitTestLine, lineFields, lineGpuPrimitive, renderLine } from "./shapes/line.js";
import { renderRectangle } from "./shapes/rectangle.js";
import { renderRoundedRect } from "./shapes/rounded-rect.js";
import { getStarPoints, renderStar } from "./shapes/star.js";
import { getTrianglePoints, renderTriangle } from "./shapes/triangle.js";
import type { ArrowShapeData, RectangleShapeData } from "./types.js";

function rectangleSerializeForAi(shape: ShapeData): Record<string, unknown> {
	const data = shape as RectangleShapeData;
	const result: Record<string, unknown> = {};
	if (typeof data.cornerRadius === "number") result.cornerRadius = data.cornerRadius;
	return result;
}

function rectangleDebugFields(shape: ShapeData): Record<string, unknown> {
	// Mirror the renderer's `?? 0` so the debug HUD shows a value for legacy
	// shapes saved without `cornerRadius` (otherwise JSON.stringify drops the
	// key and the field disappears from the panel).
	const data = shape as RectangleShapeData;
	return { cornerRadius: data.cornerRadius ?? 0 };
}

function arrowDirectionFields(shape: ShapeData): Record<string, unknown> {
	// Mirror the renderer's default so legacy arrows show their implicit direction.
	return { direction: (shape as ArrowShapeData).direction ?? "right" };
}

/** Types that fill their box, so they may also be a block (`box`) in 3D. */
const BOX_3D_TYPES: ReadonlySet<string> = new Set(["rectangle", "rounded-rect"]);

const SHAPE_RENDERERS: Record<
	string,
	(data: Parameters<typeof renderRectangle>[0]) => ReturnType<typeof renderRectangle>
> = {
	rectangle: renderRectangle,
	"rounded-rect": renderRoundedRect,
	ellipse: renderEllipse,
	triangle: renderTriangle,
	diamond: renderDiamond,
	star: renderStar,
	arrow: renderArrow,
	line: renderLine,
};

type HitTestFn = (
	data: Parameters<typeof aabbHitTest>[0],
	point: Parameters<typeof aabbHitTest>[1],
) => boolean;

const SHAPE_HIT_TESTS: Record<string, HitTestFn> = {
	rectangle: withRotation(aabbHitTest),
	"rounded-rect": withRotation(aabbHitTest),
	ellipse: withRotation(ellipseHitTest),
	triangle: withRotation((data, point) => pointInPolygon(point, getTrianglePoints(data))),
	diamond: withRotation((data, point) => pointInPolygon(point, getDiamondPoints(data))),
	star: withRotation((data, point) => pointInPolygon(point, getStarPoints(data))),
	arrow: withRotation((data, point) => pointInPolygon(point, getArrowPoints(data))),
	line: withRotation(hitTestLine),
};

type GpuPrimitiveFn = (data: ShapeData) => GpuPrimitive | null;

const SHAPE_GPU_PRIMITIVES: Record<string, GpuPrimitiveFn> = {
	rectangle: rectGpuPrimitive,
	"rounded-rect": roundedRectGpuPrimitive,
	ellipse: ellipseGpuPrimitive,
	line: lineGpuPrimitive,
};

function BasicShapeIcon() {
	return (
		<svg width="20" height="20" viewBox="0 0 20 20">
			<rect
				x="3"
				y="4"
				width="14"
				height="12"
				fill="none"
				stroke="currentColor"
				strokeWidth="1.5"
				rx="1"
			/>
		</svg>
	);
}

/** Screen pixels the pointer may travel and still count as a click. */
const CLICK_SLOP_PX = 4;

function exceedsClickSlop(start: { x: number; y: number }, event: CanvasPointerEvent): boolean {
	return Math.hypot(event.screenPoint.x - start.x, event.screenPoint.y - start.y) >= CLICK_SLOP_PX;
}

export interface BasicShapePluginOptions {
	/**
	 * When true, a click without a drag (the pointer moves less than a few
	 * screen pixels, at any zoom) places the selected subtype at its default
	 * size, centered on the click point, and selects it. Default false: a
	 * click without a drag creates nothing (only a drag creates a shape).
	 */
	clickToPlace?: boolean;
}

export function createBasicShapePlugin(options: BasicShapePluginOptions = {}): UsketchPlugin {
	const { clickToPlace = false } = options;
	return {
		id: "usketch-plugin-shape-basic",
		name: "基本シェイプ",

		setup(ctx: PluginContext) {
			// Register the shape types (an entry that draws another entry's type,
			// e.g. the arrow line, registers nothing of its own).
			for (const subtype of BASIC_SHAPE_SUBTYPES) {
				if (subtype.shapeType && subtype.shapeType !== subtype.type) continue;
				const renderer = SHAPE_RENDERERS[subtype.type];
				const hitTestFn = SHAPE_HIT_TESTS[subtype.type];
				if (!renderer || !hitTestFn) continue;

				const gpuFn = SHAPE_GPU_PRIMITIVES[subtype.type];
				const isRectangle = subtype.type === "rectangle";
				const isArrow = subtype.type === "arrow";
				const isLine = subtype.type === "line";
				// 2D shapes get an editable centered label; 1D (arrow/line) render as-is.
				const render = LABELABLE_TYPES.has(subtype.type) ? withLabel(renderer) : renderer;
				ctx.shapes.register(subtype.type, {
					render,
					getBounds,
					hitTest: hitTestFn,
					resize: createResize(1, 1),
					createDefault: subtype.createDefault,
					// A line is edited by its two end handles (see line-handles), not
					// by the box's resize / rotate handles. A horizontal line has a
					// zero-height box, so it has no minimum size.
					resizable: isLine ? false : undefined,
					rotatable: isLine ? false : undefined,
					minSize: isLine ? { width: 0, height: 0 } : undefined,
					// Box-filling types may also be a block in 3D; the rest stand or float.
					view3d: BOX_3D_TYPES.has(subtype.type) ? { modes: SHAPE_VIEW_3D_MODES } : undefined,
					gpuPrimitive: gpuFn,
					flip: isArrow ? flipArrow : isLine ? flipLine : undefined,
					serializeForAi: isRectangle
						? rectangleSerializeForAi
						: isArrow
							? arrowDirectionFields
							: isLine
								? lineFields
								: undefined,
					debugFields: isRectangle
						? rectangleDebugFields
						: isArrow
							? arrowDirectionFields
							: isLine
								? lineFields
								: undefined,
				});
			}

			// Editable centered label: double-click a 2D shape to type. Height is
			// NOT grown (the shape keeps its drawn size; text wraps/centers inside).
			const editor = createEditableTextController(ctx, {
				isEditableType: (type) => LABELABLE_TYPES.has(type),
				hitTest: (shape, point) => SHAPE_HIT_TESTS[shape.type]?.(shape, point) ?? false,
				growHeight: false,
			});

			// Tool state
			let currentSubtype = BASIC_SHAPE_SUBTYPES[0].type;
			let drawState: {
				startX: number;
				startY: number;
				shapeId: string;
				/** The Shape type being drawn. */
				type: string;
				/** The picker entry it was drawn with. */
				subtype: string;
				startScreen: { x: number; y: number };
				/** Pointer travelled at least CLICK_SLOP_PX on screen (i.e. not a click). */
				moved: boolean;
			} | null = null;

			// Listen for subtype changes from the toolbar picker
			const offSubtype = ctx.events.on<{ type: string }>("basic-shape:select-subtype", (data) => {
				currentSubtype = data.type;
			});

			// Control HUD 用 Action（Demo の subtype picker 相当）
			const offSubtypeAction = ctx.actions.register({
				id: "basic-shape:subtype",
				requires: PERMISSIONS.pageEdit,
				label: "Shape subtype",
				group: "Basic shape",
				params: [
					{
						name: "type",
						type: "enum",
						default: BASIC_SHAPE_SUBTYPES[0].type,
						options: BASIC_SHAPE_SUBTYPES.map((s) => ({ value: s.type, label: s.label })),
					},
				],
				run: ({ type }) => ctx.events.emit("basic-shape:select-subtype", { type }),
			});

			function onPointerDown(toolCtx: ToolContext, event: CanvasPointerEvent) {
				const subtype = BASIC_SHAPE_SUBTYPES.find((s) => s.type === currentSubtype);
				if (!subtype) return;

				const id = generateId();
				drawState = {
					startX: event.worldPoint.x,
					startY: event.worldPoint.y,
					shapeId: id,
					type: subtype.shapeType ?? subtype.type,
					subtype: subtype.type,
					startScreen: { ...event.screenPoint },
					moved: false,
				};
				const shape = subtype.createDefault({ id, x: event.worldPoint.x, y: event.worldPoint.y });
				shape.width = 0;
				shape.height = 0;
				shape.style = { ...toolCtx.store.getStyleSettings() };
				toolCtx.store.addShape(shape);
			}

			function onPointerMove(toolCtx: ToolContext, event: CanvasPointerEvent) {
				if (!drawState) return;
				if (exceedsClickSlop(drawState.startScreen, event)) drawState.moved = true;
				const start = { x: drawState.startX, y: drawState.startY };
				toolCtx.store.updateShape(
					drawState.shapeId,
					getDrawDragPatch(drawState.type, start, event.worldPoint, { constrain: event.shiftKey }),
				);
			}

			function onPointerUp(toolCtx: ToolContext, event: CanvasPointerEvent) {
				if (!drawState) return;
				const draw = drawState;
				if (exceedsClickSlop(draw.startScreen, event)) draw.moved = true;
				const shape = toolCtx.store.getShape(draw.shapeId);
				const subtype = BASIC_SHAPE_SUBTYPES.find((s) => s.type === draw.subtype);
				if (clickToPlace && !draw.moved && shape && subtype) {
					// A click (the pointer barely moved on screen, at any zoom) places
					// the default size with the click point at its center.
					toolCtx.store.deleteShape(draw.shapeId);
					const placed = subtype.createDefault({
						id: draw.shapeId,
						x: draw.startX,
						y: draw.startY,
					});
					placed.x -= placed.width / 2;
					placed.y -= placed.height / 2;
					placed.style = { ...toolCtx.store.getStyleSettings() };
					toolCtx.commands.execute(createAddShapeCommand(toolCtx.store, placed));
					toolCtx.store.setSelection([placed.id]);
				} else if (shape && isDrawnShapeKept(draw.type, shape)) {
					toolCtx.store.deleteShape(draw.shapeId);
					toolCtx.commands.execute(createAddShapeCommand(toolCtx.store, shape));
				} else {
					toolCtx.store.deleteShape(draw.shapeId);
				}
				drawState = null;
				toolCtx.store.resetToDefaultTool();
			}

			ctx.tools.register("basic-shape-draw", {
				icon: BasicShapeIcon,
				cursor: "crosshair",
				shortcut: "r",
				order: 10,
				onPointerDown,
				onPointerMove,
				onPointerUp,
			});

			// ── Line: end handles, arrow head / line style actions, service ──
			// The handles are added to the select tool's (ctx.ui.selectionHandles).
			const offLineHandles = ctx.ui?.selectionHandles?.register(createLineEndHandleProvider());
			const hasLine = () => selectedLineIds(ctx.store).length > 0;
			const runOnSelectedLines = (
				make: (ids: string[]) => ReturnType<typeof setLineArrowHead>,
			): void => {
				const command = make(selectedLineIds(ctx.store));
				if (command) ctx.commands.execute(command);
			};
			const offLineActions = [
				ctx.actions.register({
					id: "line:arrow-head",
					requires: PERMISSIONS.pageEdit,
					label: "Arrow head",
					group: "Line",
					isEnabled: hasLine,
					params: [
						{
							name: "value",
							type: "enum",
							default: "forward",
							options: [
								{ value: "none", label: "None" },
								{ value: "forward", label: "Forward" },
								{ value: "backward", label: "Backward" },
								{ value: "both", label: "Both" },
							],
						},
					],
					run: ({ value }) =>
						runOnSelectedLines((ids) => setLineArrowHead(ctx.store, ids, value as ArrowHead)),
				}),
				ctx.actions.register({
					id: "line:line-style",
					requires: PERMISSIONS.pageEdit,
					label: "Line style",
					group: "Line",
					isEnabled: hasLine,
					params: [
						{
							name: "value",
							type: "enum",
							default: "solid",
							options: [
								{ value: "solid", label: "Solid" },
								{ value: "dashed", label: "Dashed" },
								{ value: "dotted", label: "Dotted" },
							],
						},
					],
					run: ({ value }) =>
						runOnSelectedLines((ids) => setLineStyle(ctx.store, ids, value as LineStyle)),
				}),
			];

			// Provided last, after every throw-prone registration above.
			const unprovideLineService = basicLineService.provide(
				ctx.services,
				createBasicLineApi(ctx.store, ctx.commands),
			);

			return () => {
				editor.teardown();
				offSubtype();
				offSubtypeAction();
				offLineHandles?.();
				for (const off of offLineActions) off();
				unprovideLineService();
			};
		},
	};
}

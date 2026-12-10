import type {
	CanvasPointerEvent,
	SelectionHandleDrag,
	SelectionHandleProvider,
	ShapeData,
	ToolContext,
} from "@edv4h/usketch-shared";
import { createBatchUpdateShapesCommand } from "@edv4h/usketch-store";
import { isLineShape, pickKeys } from "./line-ops.js";
import { getLineEnds, type LineEnd, moveLineEnd } from "./shapes/line.js";

/** Id of the selection handle provider for a selected line's two ends. */
export const LINE_END_HANDLES_ID = "basic-line-ends";

const HANDLE_RADIUS = 5;
/** Screen px the pointer must travel before a press on an end becomes a drag. */
const MIN_DRAG_SCREEN_PX = 3;

function selectedLine(
	selection: ReadonlySet<string>,
	getShape: (id: string) => ShapeData | undefined,
): ShapeData | null {
	if (selection.size !== 1) return null;
	const shape = getShape([...selection][0] as string);
	return isLineShape(shape) ? shape : null;
}

/**
 * Drag one end of a line. The shape follows the pointer live (so the snap
 * plugin's guides apply to the moving end, which is a corner of the box) and
 * the release commits one undo step. Shift keeps the line at 15° steps.
 */
export function createLineEndDrag(
	ctx: ToolContext,
	line: ShapeData,
	which: LineEnd,
	pressScreenPoint: { x: number; y: number },
): SelectionHandleDrag {
	const original = { ...line };
	let moved = false;
	let lastPatch: Partial<ShapeData> | null = null;

	return {
		cursor: "grabbing",
		move(event: CanvasPointerEvent) {
			if (!moved) {
				const d = Math.hypot(
					event.screenPoint.x - pressScreenPoint.x,
					event.screenPoint.y - pressScreenPoint.y,
				);
				if (d < MIN_DRAG_SCREEN_PX) return;
				moved = true;
			}
			lastPatch = moveLineEnd(original, which, event.worldPoint, { constrain: event.shiftKey });
			ctx.store.updateShape(original.id, lastPatch);
		},
		end() {
			if (!moved || !lastPatch) return false;
			// Commit what the shape became (after any snapping), from the press.
			const now = ctx.store.getShape(original.id);
			if (!now) return true;
			const to = pickKeys(now, lastPatch);
			ctx.commands.execute(
				createBatchUpdateShapesCommand(ctx.store, [
					{ id: original.id, from: pickKeys(original, lastPatch), to },
				]),
			);
			return true;
		},
		cancel() {
			if (moved && lastPatch) ctx.store.updateShape(original.id, pickKeys(original, lastPatch));
		},
	};
}

/** The two ends of the selected line as select-tool handles. */
export function createLineEndHandleProvider(): SelectionHandleProvider {
	return {
		id: LINE_END_HANDLES_ID,
		getHandles({ selection, store }) {
			const line = selectedLine(selection, (id) => store.getShape(id));
			if (!line || line.locked) return [];
			const { start, end } = getLineEnds(line);
			return [
				{ id: "start", point: start, cursor: "grab", shapeId: line.id },
				{ id: "end", point: end, cursor: "grab", shapeId: line.id },
			];
		},
		startDrag(handle, event, ctx) {
			const line = selectedLine(ctx.store.getSelection(), (id) => ctx.store.getShape(id));
			if (!line) return null;
			return createLineEndDrag(ctx, line, handle.id as LineEnd, event.screenPoint);
		},
		render(ctx) {
			if (ctx.handles.length === 0) return null;
			return (
				<svg
					style={{
						position: "absolute",
						left: 0,
						top: 0,
						width: "100%",
						height: "100%",
						overflow: "visible",
						pointerEvents: "none",
					}}
					aria-hidden
				>
					{ctx.handles.map((h) => {
						const p = ctx.toScreen(h);
						const r = HANDLE_RADIUS + (ctx.hoveredHandleId === h.id ? 1 : 0);
						return (
							<circle
								key={h.id}
								cx={p.x}
								cy={p.y}
								r={r}
								strokeWidth={1.5}
								style={{ fill: ctx.colors.fill, stroke: ctx.colors.stroke }}
							/>
						);
					})}
				</svg>
			);
		},
	};
}

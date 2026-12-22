import type { BoardStore, ShapeData, ShapeRegistry, Viewport } from "@edv4h/usketch-shared";
import { isReadOnly, isShapeResizable, safeRotation } from "@edv4h/usketch-shared";
import { memo, useSyncExternalStore } from "react";
import { getMovingSelection, subscribeMovingSelection } from "./drag-state.js";
import { getDropTargetId, subscribeDropTarget } from "./drop-target-state.js";
import type { MarqueeMode } from "./marquee-state.js";
import {
	getMarqueeHitIds,
	getMarqueeMode,
	getMarqueeRect,
	subscribeMarquee,
} from "./marquee-state.js";
import type { OverlayColorStore } from "./overlay-colors.js";
import {
	getHandlePositions,
	getMultiSelectionBounds,
	getShapeBounds,
	HANDLE_SIZE,
} from "./resize-utils.js";
import { useView3dShown } from "./selection-outline-3d.js";

interface SelectionOverlayProps {
	store: BoardStore;
	shapes: ShapeRegistry;
	viewport: Viewport;
	colors: OverlayColorStore;
}

/**
 * One shape's outline in a multi-selection or under a marquee. Memoised on the
 * shape object itself (the store replaces it on every change), so a marquee
 * drag — which re-renders the overlay on each pointer move with the same hits —
 * or a hover change only re-renders the outlines whose shape or the viewport
 * actually changed, not every selected/hit shape.
 */
const ShapeBoundingBox = memo(function ShapeBoundingBox({
	shape,
	shapes,
	viewport,
	strokeColor,
}: {
	shape: ShapeData;
	shapes: ShapeRegistry;
	viewport: Viewport;
	strokeColor: string;
}) {
	const def = shapes.get(shape.type);
	const bounds = def
		? def.getBounds(shape)
		: { x: shape.x, y: shape.y, width: shape.width, height: shape.height };
	const rotation = safeRotation(shape.rotation);
	const bx = bounds.x * viewport.zoom + viewport.x;
	const by = bounds.y * viewport.zoom + viewport.y;
	const bw = bounds.width * viewport.zoom;
	const bh = bounds.height * viewport.zoom;
	const bcx = bx + bw / 2;
	const bcy = by + bh / 2;
	return (
		<g transform={rotation ? `rotate(${rotation}, ${bcx}, ${bcy})` : undefined}>
			<rect
				x={bx}
				y={by}
				width={bw}
				height={bh}
				fill="none"
				strokeWidth={1}
				style={{ stroke: strokeColor }}
			/>
		</g>
	);
});

/** Outlines for `ids`, skipping ids whose shape is gone. */
function shapeOutlines(
	ids: Iterable<string>,
	keyPrefix: string,
	store: BoardStore,
	shapes: ShapeRegistry,
	viewport: Viewport,
	strokeColor: string,
) {
	const out = [];
	for (const id of ids) {
		const shape = store.getShape(id);
		if (!shape) continue;
		out.push(
			<ShapeBoundingBox
				key={`${keyPrefix}${id}`}
				shape={shape}
				shapes={shapes}
				viewport={viewport}
				strokeColor={strokeColor}
			/>,
		);
	}
	return out;
}

export function SelectionOverlay({ store, shapes, viewport, colors }: SelectionOverlayProps) {
	const { strokeColor, handleFillColor } = useSyncExternalStore(
		colors.subscribe,
		colors.getSnapshot,
		colors.getSnapshot,
	);
	const selection = useSyncExternalStore(
		(cb) => store.subscribe(cb),
		() => store.getSelection(),
		() => store.getSelection(),
	);

	const activeToolId = useSyncExternalStore(
		(cb) => store.subscribe(cb),
		() => store.getActiveToolId(),
		() => store.getActiveToolId(),
	);

	const marqueeRect = useSyncExternalStore(subscribeMarquee, getMarqueeRect, getMarqueeRect);
	const marqueeHitIds = useSyncExternalStore(subscribeMarquee, getMarqueeHitIds, getMarqueeHitIds);
	const marqueeMode: MarqueeMode = useSyncExternalStore(
		subscribeMarquee,
		getMarqueeMode,
		getMarqueeMode,
	);

	const isMoving = useSyncExternalStore(
		subscribeMovingSelection,
		getMovingSelection,
		getMovingSelection,
	);

	const hoveredId = useSyncExternalStore(
		(cb) => store.subscribe(cb),
		() => store.getHoveredShapeId(),
		() => store.getHoveredShapeId(),
	);
	const dropTargetId = useSyncExternalStore(subscribeDropTarget, getDropTargetId, getDropTargetId);
	// A read-only page can only select: no resize / rotate handles.
	const readOnly = useSyncExternalStore(
		(cb) => store.subscribe(cb),
		() => isReadOnly(store),
		() => isReadOnly(store),
	);
	// In 3D the selection is outlined where each shape is drawn (selection-outline-3d).
	const in3d = useView3dShown(store);

	if (activeToolId !== "select" || in3d) return null;

	// Drop target indicator: shown during move even when isMoving is true
	const dropBounds = dropTargetId ? getShapeBounds(store, shapes, dropTargetId) : null;
	const dropRotation = dropTargetId ? safeRotation(store.getShape(dropTargetId)?.rotation) : 0;
	const dropIndicator = dropBounds ? (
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
		>
			<rect
				x={dropBounds.x * viewport.zoom + viewport.x}
				y={dropBounds.y * viewport.zoom + viewport.y}
				width={dropBounds.width * viewport.zoom}
				height={dropBounds.height * viewport.zoom}
				transform={
					dropRotation
						? `rotate(${dropRotation}, ${(dropBounds.x + dropBounds.width / 2) * viewport.zoom + viewport.x}, ${(dropBounds.y + dropBounds.height / 2) * viewport.zoom + viewport.y})`
						: undefined
				}
				fill="none"
				strokeWidth={2}
				style={{ stroke: strokeColor }}
			/>
		</svg>
	) : null;

	if (isMoving) return dropIndicator;

	// Hover indicator: show outline on shape under cursor (if not already selected)
	const showHover = hoveredId && !selection.has(hoveredId);
	const hoverShape = showHover ? store.getShape(hoveredId) : null;
	const hoverBounds = showHover ? getShapeBounds(store, shapes, hoveredId) : null;
	const hoverRotation = safeRotation(hoverShape?.rotation);
	const hoverIndicator = hoverBounds
		? (() => {
				const hx = hoverBounds.x * viewport.zoom + viewport.x;
				const hy = hoverBounds.y * viewport.zoom + viewport.y;
				const hw = hoverBounds.width * viewport.zoom;
				const hh = hoverBounds.height * viewport.zoom;
				const hcx = hx + hw / 2;
				const hcy = hy + hh / 2;
				return (
					<g transform={hoverRotation ? `rotate(${hoverRotation}, ${hcx}, ${hcy})` : undefined}>
						<rect
							x={hx}
							y={hy}
							width={hw}
							height={hh}
							fill="none"
							style={{ stroke: strokeColor }}
							strokeWidth={2}
							opacity={0.8}
						/>
					</g>
				);
			})()
		: null;

	// Single selection: bounding box + handles + rotation handle
	if (selection.size === 1 && !marqueeRect) {
		const shapeId = [...selection][0];
		const shape = store.getShape(shapeId);
		if (!shape) return null;

		const def = shapes.get(shape.type);
		const bounds = def
			? def.getBounds(shape)
			: { x: shape.x, y: shape.y, width: shape.width, height: shape.height };

		const sx = bounds.x * viewport.zoom + viewport.x;
		const sy = bounds.y * viewport.zoom + viewport.y;
		const sw = bounds.width * viewport.zoom;
		const sh = bounds.height * viewport.zoom;

		const rotation = safeRotation(shape.rotation);
		const screenCx = sx + sw / 2;
		const screenCy = sy + sh / 2;

		// Hide resize handles when the shape is not resizable (boolean or predicate)
		const hideHandles = readOnly || !isShapeResizable(def, shape);
		const positions = getHandlePositions(bounds, viewport);
		const half = HANDLE_SIZE / 2;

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
			>
				{hoverIndicator}
				<g transform={rotation ? `rotate(${rotation}, ${screenCx}, ${screenCy})` : undefined}>
					<rect
						x={sx}
						y={sy}
						width={sw}
						height={sh}
						fill="none"
						style={{ stroke: strokeColor }}
						strokeWidth={1}
					/>
					{!hideHandles &&
						[...positions.entries()].map(([handle, pos]) => (
							<rect
								key={handle}
								x={pos.x - half}
								y={pos.y - half}
								width={HANDLE_SIZE}
								height={HANDLE_SIZE}
								strokeWidth={1}
								style={{ fill: handleFillColor, stroke: strokeColor }}
							/>
						))}
				</g>
			</svg>
		);
	}

	// Multi selection / marquee drag
	const multiBounds = selection.size > 1 ? getMultiSelectionBounds(store, shapes, selection) : null;
	const hasMarqueeHits = marqueeRect && marqueeHitIds.length > 0;

	if (!multiBounds && !marqueeRect && !hoverIndicator) return null;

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
		>
			{hoverIndicator}
			{/* Individual bounding boxes for confirmed selection */}
			{multiBounds && shapeOutlines(selection, "", store, shapes, viewport, strokeColor)}
			{/* Combined bounding box for confirmed selection */}
			{multiBounds && (
				<>
					<rect
						x={multiBounds.x * viewport.zoom + viewport.x}
						y={multiBounds.y * viewport.zoom + viewport.y}
						width={multiBounds.width * viewport.zoom}
						height={multiBounds.height * viewport.zoom}
						fill="none"
						style={{ stroke: strokeColor }}
						strokeWidth={1}
						strokeDasharray="4 2"
					/>
					{!readOnly &&
						[...getHandlePositions(multiBounds, viewport).entries()].map(([handle, pos]) => (
							<rect
								key={`multi-handle-${handle}`}
								x={pos.x - HANDLE_SIZE / 2}
								y={pos.y - HANDLE_SIZE / 2}
								width={HANDLE_SIZE}
								height={HANDLE_SIZE}
								strokeWidth={1}
								style={{ fill: handleFillColor, stroke: strokeColor }}
							/>
						))}
				</>
			)}
			{/* Individual bounding boxes for marquee-hovered shapes */}
			{hasMarqueeHits &&
				shapeOutlines(marqueeHitIds, "marquee-", store, shapes, viewport, strokeColor)}
			{/* Marquee rectangle (world-space → screen-space) */}
			{marqueeRect && (
				<rect
					x={marqueeRect.x * viewport.zoom + viewport.x}
					y={marqueeRect.y * viewport.zoom + viewport.y}
					width={marqueeRect.width * viewport.zoom}
					height={marqueeRect.height * viewport.zoom}
					fill={marqueeMode === "contain" ? "rgba(38, 128, 235, 0.08)" : "rgba(38, 128, 235, 0.1)"}
					style={{ stroke: strokeColor }}
					strokeWidth={1}
					strokeDasharray={marqueeMode === "contain" ? undefined : "4 2"}
				/>
			)}
		</svg>
	);
}

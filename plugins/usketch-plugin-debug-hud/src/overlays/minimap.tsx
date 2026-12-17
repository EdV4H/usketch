import type { BoardStore, ShapeData, Viewport } from "@edv4h/usketch-shared";
import { computeMinimap, type MinimapRect, zoomBy } from "@edv4h/usketch-shared";
import { memo, useMemo } from "react";
import { STOP_CANVAS_PROPAGATION } from "../stop-propagation.js";
import {
	ACCENT_DIM,
	MINI_BUTTON,
	PANEL_BG,
	PANEL_BLUR,
	PANEL_BORDER_RADIUS,
	TEXT_COLOR,
} from "../styles.js";

interface MinimapProps {
	store: BoardStore;
	shapes: ReadonlyMap<string, ShapeData>;
	viewport: Viewport;
	selection: ReadonlySet<string>;
	/** Left offset so the minimap clears the Controls dock. Default 8. */
	offsetLeft?: number;
}

const MAP_W = 140;
const MAP_H = 90;
const PADDING = 20;

/** The world box of the shapes, compared the same way `computeMinimap` does. */
function shapesBox(shapes: readonly ShapeData[]) {
	let minX = Infinity;
	let minY = Infinity;
	let maxX = -Infinity;
	let maxY = -Infinity;
	for (const s of shapes) {
		if (s.x < minX) minX = s.x;
		if (s.y < minY) minY = s.y;
		if (s.x + s.width > maxX) maxX = s.x + s.width;
		if (s.y + s.height > maxY) maxY = s.y + s.height;
	}
	return { minX, minY, maxX, maxY };
}

export function Minimap({ store, shapes, viewport, selection, offsetLeft = 8 }: MinimapProps) {
	// The HUD re-renders on every pan / zoom frame; the shapes and their box only change
	// when the shapes do.
	const shapeArr = useMemo(() => Array.from(shapes.values()), [shapes]);
	const box = useMemo(() => shapesBox(shapeArr), [shapeArr]);

	// viewport.x/y is a screen-space translate offset, not a world origin.
	const vpWorldX = -viewport.x / viewport.zoom;
	const vpWorldY = -viewport.y / viewport.zoom;
	const vpWorldW = window.innerWidth / viewport.zoom;
	const vpWorldH = window.innerHeight / viewport.zoom;

	// The map covers viewport ∪ shapes — the same range `computeMinimap` takes. While the
	// viewport stays inside the shapes' box that range does not move, so the dots (which
	// depend on the viewport only through it) are kept as they are.
	const minX = box.minX < vpWorldX ? box.minX : vpWorldX;
	const minY = box.minY < vpWorldY ? box.minY : vpWorldY;
	const maxX = box.maxX > vpWorldX + vpWorldW ? box.maxX : vpWorldX + vpWorldW;
	const maxY = box.maxY > vpWorldY + vpWorldH ? box.maxY : vpWorldY + vpWorldH;
	// biome-ignore lint/correctness/useExhaustiveDependencies: the viewport enters only through the range (minX..maxY); its own rect is projected below on every render
	const map = useMemo(
		() =>
			computeMinimap({
				shapes: shapeArr,
				viewportWorld: { x: vpWorldX, y: vpWorldY, width: vpWorldW, height: vpWorldH },
				mapWidth: MAP_W,
				mapHeight: MAP_H,
				padding: PADDING,
				minSize: 2,
			}),
		[shapeArr, minX, minY, maxX, maxY],
	);
	// Same projection as `computeMinimap`'s viewport rect, for this frame's viewport.
	const { scale, worldBounds } = map;
	const viewportRect = {
		x: (vpWorldX - worldBounds.minX + PADDING) * scale,
		y: (vpWorldY - worldBounds.minY + PADDING) * scale,
		width: vpWorldW * scale,
		height: vpWorldH * scale,
	};

	// Zoom about the screen center, matching the old TopBar zoom controls.
	// Discrete button → smooth by default (shared helper animates).
	const zoomAt = (factor: number) => zoomBy(store, factor);
	const resetZoom = () => store.animateViewportTo({ x: 0, y: 0, zoom: 1 });

	return (
		<div
			{...STOP_CANVAS_PROPAGATION}
			style={{
				position: "absolute",
				bottom: 8,
				left: offsetLeft,
				width: MAP_W,
				background: PANEL_BG,
				borderRadius: PANEL_BORDER_RADIUS,
				backdropFilter: PANEL_BLUR,
				pointerEvents: "auto",
				overflow: "hidden",
			}}
		>
			{/* Map area */}
			<div style={{ position: "relative", width: MAP_W, height: MAP_H, overflow: "hidden" }}>
				<MinimapDots rects={map.rects} selection={selection} />
				{/* Viewport rect */}
				<div
					style={{
						position: "absolute",
						left: viewportRect.x,
						top: viewportRect.y,
						width: viewportRect.width,
						height: viewportRect.height,
						border: `1px solid ${ACCENT_DIM}`,
						borderRadius: 2,
						boxSizing: "border-box",
					}}
				/>
			</div>

			{/* Zoom controls (旧 TopBar の ZoomControls をここへ集約) */}
			<div
				style={{
					display: "flex",
					alignItems: "center",
					justifyContent: "space-between",
					gap: 4,
					padding: "4px 6px",
					borderTop: "1px solid rgba(255,255,255,0.08)",
				}}
			>
				<button
					type="button"
					title="ズームアウト"
					style={{ ...MINI_BUTTON, minWidth: 24 }}
					onClick={() => zoomAt(0.8)}
				>
					−
				</button>
				<button
					type="button"
					title="100% にリセット"
					onClick={resetZoom}
					style={{
						flex: 1,
						background: "transparent",
						border: "none",
						color: TEXT_COLOR,
						cursor: "pointer",
						fontFamily: "inherit",
						fontSize: 11,
						fontVariantNumeric: "tabular-nums",
					}}
				>
					{Math.round(viewport.zoom * 100)}%
				</button>
				<button
					type="button"
					title="ズームイン"
					style={{ ...MINI_BUTTON, minWidth: 24 }}
					onClick={() => zoomAt(1.25)}
				>
					+
				</button>
			</div>
		</div>
	);
}

/** The shapes as dots. Skipped on a pan / zoom frame that leaves the map's range alone. */
const MinimapDots = memo(function MinimapDots({
	rects,
	selection,
}: {
	rects: readonly MinimapRect[];
	selection: ReadonlySet<string>;
}) {
	return rects.map((r) => (
		<div
			key={r.id}
			style={{
				position: "absolute",
				left: r.x,
				top: r.y,
				width: r.width,
				height: r.height,
				background: selection.has(r.id) ? "rgba(99, 102, 241, 0.8)" : "rgba(255, 255, 255, 0.4)",
				borderRadius: 1,
			}}
		/>
	));
});

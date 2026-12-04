import type { BoundingBox, Point, ShapeData } from "@edv4h/usketch-shared";
import { useCallback, useSyncExternalStore } from "react";
import { TITLE_HEIGHT } from "../constants.js";
import { setEditingFrameTitle } from "../frame-title-editor.js";
import type { FrameSkinRegistry } from "../skin/frame-skin-registry.js";
import { FrameSkinView } from "../skin/frame-skin-view.js";
import type { FrameShapeData } from "../types.js";

export { TITLE_HEIGHT };

/**
 * Draws a frame. With `skins`, a frame whose `frameSkin` names a registered skin draws
 * that skin on its edges and corners instead of its plain border.
 */
export function renderFrame(shape: ShapeData, skins?: FrameSkinRegistry) {
	const data = shape as FrameShapeData;
	const title = data.frameTitle ?? "Frame";

	// Position/size is handled by ShapeWrapper (position: absolute; left/top/width/height).
	// Render content at (0,0) within the wrapper — no position styling needed.
	return (
		<>
			{/* Title bar — placed just above the frame, out of flow. (A negative
			    top margin would collapse through the wrapper when the GPU 3D view
			    copies it with `position: relative`, shifting the whole picture up.)
			    Interactive so a double-click starts inline rename (single clicks
			    still bubble to the canvas for selection/drag). */}
			{/* biome-ignore lint/a11y/noStaticElementInteractions: canvas title, double-click to rename */}
			<div
				title="ダブルクリックで名前を変更"
				onDoubleClick={(e) => {
					e.stopPropagation();
					setEditingFrameTitle(data.id);
				}}
				style={{
					position: "absolute",
					left: 0,
					top: -TITLE_HEIGHT,
					height: TITLE_HEIGHT,
					display: "flex",
					alignItems: "center",
					paddingLeft: 6,
					fontSize: 12,
					fontFamily: "system-ui, sans-serif",
					color: "#666",
					userSelect: "none",
					whiteSpace: "nowrap",
					overflow: "hidden",
					width: "fit-content",
					maxWidth: "100%",
					pointerEvents: "auto",
					cursor: "text",
				}}
			>
				{title}
			</div>
			<FrameBody data={data} skins={skins} />
		</>
	);
}

/**
 * The frame's body: its fill, and either its plain border or its skin. Subscribes to the
 * skin registry, so a skin registered after the frame was drawn shows up.
 */
function FrameBody({ data, skins }: { data: FrameShapeData; skins?: FrameSkinRegistry }) {
	const skinId = data.frameSkin?.id;
	// Only a frame that names a skin listens to the registry.
	const subscribe = useCallback(
		(listener: () => void) => (skinId !== undefined && skins?.subscribe(listener)) || (() => {}),
		[skins, skinId],
	);
	const skin = useSyncExternalStore(subscribe, () =>
		skinId === undefined ? undefined : skins?.get(skinId),
	);
	const bgColor = data.style.fill === "transparent" ? "#f8f8f8" : data.style.fill;
	return (
		<>
			<div
				style={{
					width: "100%",
					height: "100%",
					backgroundColor: bgColor,
					opacity: data.style.opacity,
					border: skin ? undefined : `${data.style.strokeWidth}px solid ${data.style.stroke}`,
					borderRadius: skin ? undefined : 4,
					boxSizing: "border-box",
					pointerEvents: "none",
				}}
			/>
			{skin && <FrameSkinView skin={skin} shape={data} />}
		</>
	);
}

export function getBoundsFrame(data: ShapeData): BoundingBox {
	return { x: data.x, y: data.y, width: data.width, height: data.height };
}

export function hitTestFrame(data: ShapeData, point: Point): boolean {
	// Frame body
	if (
		point.x >= data.x &&
		point.x <= data.x + data.width &&
		point.y >= data.y &&
		point.y <= data.y + data.height
	) {
		return true;
	}
	// Title label above the frame
	return (
		point.x >= data.x &&
		point.x <= data.x + data.width &&
		point.y >= data.y - TITLE_HEIGHT &&
		point.y < data.y
	);
}

export function resizeFrame(data: ShapeData, handle: string, delta: Point): ShapeData {
	const result = { ...data };
	const minW = 50;
	const minH = 50;

	if (handle.includes("e")) {
		result.width = Math.max(minW, data.width + delta.x);
	}
	if (handle.includes("w")) {
		const newWidth = Math.max(minW, data.width - delta.x);
		result.x = data.x + data.width - newWidth;
		result.width = newWidth;
	}
	if (handle.includes("s")) {
		result.height = Math.max(minH, data.height + delta.y);
	}
	if (handle.includes("n")) {
		const newHeight = Math.max(minH, data.height - delta.y);
		result.y = data.y + data.height - newHeight;
		result.height = newHeight;
	}

	return result;
}

export function createDefaultFrame(params: { id: string; x: number; y: number }): FrameShapeData {
	return {
		id: params.id,
		type: "frame",
		x: params.x,
		y: params.y,
		width: 300,
		height: 200,
		style: { fill: "#f8f8f8", stroke: "#cccccc", strokeWidth: 1, opacity: 1 },
		frameTitle: "Frame",
	};
}

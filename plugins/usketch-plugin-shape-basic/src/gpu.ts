import { cssColorToRgbaOrDefault, type GpuPrimitive, type ShapeData } from "@edv4h/usketch-shared";
import type { RectangleShapeData } from "./types.js";

export function rectGpuPrimitive(data: RectangleShapeData): GpuPrimitive {
	return {
		kind: "rect",
		bounds: { x: data.x, y: data.y, width: data.width, height: data.height },
		cornerRadius: data.cornerRadius ?? 0,
		fill: cssColorToRgbaOrDefault(data.style.fill),
		stroke: cssColorToRgbaOrDefault(data.style.stroke),
		strokeWidth: data.style.strokeWidth,
		opacity: data.style.opacity,
		rotation: data.rotation,
	};
}

export function roundedRectGpuPrimitive(data: ShapeData): GpuPrimitive {
	const cornerRadius = Math.min(data.width, data.height) / 4;
	return {
		kind: "rect",
		bounds: { x: data.x, y: data.y, width: data.width, height: data.height },
		cornerRadius,
		fill: cssColorToRgbaOrDefault(data.style.fill),
		stroke: cssColorToRgbaOrDefault(data.style.stroke),
		strokeWidth: data.style.strokeWidth,
		opacity: data.style.opacity,
		rotation: data.rotation,
	};
}

export function ellipseGpuPrimitive(data: ShapeData): GpuPrimitive {
	return {
		kind: "ellipse",
		bounds: { x: data.x, y: data.y, width: data.width, height: data.height },
		fill: cssColorToRgbaOrDefault(data.style.fill),
		stroke: cssColorToRgbaOrDefault(data.style.stroke),
		strokeWidth: data.style.strokeWidth,
		opacity: data.style.opacity,
		rotation: data.rotation,
	};
}

export { lineGpuPrimitive } from "./shapes/line.js";

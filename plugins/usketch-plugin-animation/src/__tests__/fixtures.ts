import type { ShapeData } from "@edv4h/usketch-shared";
import type { AnimationClip, ClipStart } from "../types.js";

export function rect(id: string, x: number, y: number, extra: Partial<ShapeData> = {}): ShapeData {
	return {
		id,
		type: "rectangle",
		x,
		y,
		width: 100,
		height: 50,
		style: { fill: "#fff", stroke: "#000", strokeWidth: 1, opacity: 1 },
		...extra,
	};
}

export function frame(id: string, x: number, y: number, w = 800, h = 450): ShapeData {
	return { ...rect(id, x, y), type: "frame", width: w, height: h };
}

export function fadeIn(
	id: string,
	order: string,
	start: ClipStart = "click",
	duration = 1000,
	delay?: number,
): AnimationClip {
	return {
		id,
		kind: "entrance",
		preset: "fade-in",
		trigger: { kind: "step", order, start, ...(delay ? { delay } : {}) },
		duration,
		tracks: {
			opacity: [
				{ t: 0, v: 0, ease: "linear" },
				{ t: duration, v: 1 },
			],
		},
	};
}

export function withClips(shape: ShapeData, clips: AnimationClip[]): ShapeData {
	return { ...shape, "x-animation": { v: 1, clips } };
}

export function mapOf(...shapes: ShapeData[]): Map<string, ShapeData> {
	return new Map(shapes.map((s) => [s.id, s]));
}

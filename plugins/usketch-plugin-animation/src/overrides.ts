// Turn "slide S, step k, t ms into it" into render-only overrides. Pure.
import type { ShapeData, ShapeRenderOverride } from "@edv4h/usketch-shared";
import { combineValues, isNeutral, sampleClip } from "./sample.js";
import type { SlideTimeline } from "./timeline.js";
import { type AnimValues, NEUTRAL } from "./types.js";

/** Where playback is: step `step`, `elapsed` ms into it (`Infinity` = the step has finished). */
export interface PlayPosition {
	step: number;
	elapsed: number;
}

/** Every animated shape's own values at `pos` (clips of earlier steps finished, later ones not started). */
export function valuesAt(tl: SlideTimeline, pos: PlayPosition): Map<string, AnimValues> {
	const out = new Map<string, AnimValues>();
	for (const c of tl.clips) {
		const local =
			c.step < pos.step
				? Number.POSITIVE_INFINITY
				: c.step > pos.step
					? Number.NEGATIVE_INFINITY
					: pos.elapsed - c.start;
		const t = Math.max(-1, Math.min(local, c.clip.duration + 1));
		const v = sampleClip(c.clip, t);
		const prev = out.get(c.shapeId);
		out.set(c.shapeId, prev ? combineValues(prev, v) : v);
	}
	return out;
}

/** Hidden below this opacity (so an entrance waiting for its step isn't clickable or drawn). */
const HIDE_BELOW = 0.001;

interface Xf {
	cx: number;
	cy: number;
	v: AnimValues;
}

/** Map point `p` through an animated ancestor (`v` applied about its centre). */
function through(p: { x: number; y: number }, a: Xf): { x: number; y: number } {
	const rad = (a.v.rotate * Math.PI) / 180;
	const cos = Math.cos(rad) * a.v.scale;
	const sin = Math.sin(rad) * a.v.scale;
	const rx = p.x - a.cx;
	const ry = p.y - a.cy;
	return {
		x: a.cx + a.v.dx + rx * cos - ry * sin,
		y: a.cy + a.v.dy + rx * sin + ry * cos,
	};
}

/**
 * Render overrides for the shapes `values` animates and their descendants (a frame
 * or group that moves carries its children, rotating and scaling them about its centre).
 */
export function toRenderOverrides(
	shapes: ReadonlyMap<string, ShapeData>,
	values: ReadonlyMap<string, AnimValues>,
): Map<string, ShapeRenderOverride> {
	const out = new Map<string, ShapeRenderOverride>();
	if (values.size === 0) return out;

	// Animated ancestors of a shape, nearest first (memoized per id).
	const chainMemo = new Map<string, Xf[]>();
	const animatedChain = (s: ShapeData, depth = 0): Xf[] => {
		const cached = chainMemo.get(s.id);
		if (cached) return cached;
		let chain: Xf[] = [];
		const parent = typeof s.parentId === "string" ? shapes.get(s.parentId) : undefined;
		if (parent && depth < 64) {
			const up = animatedChain(parent, depth + 1);
			const pv = values.get(parent.id);
			chain = pv
				? [{ cx: parent.x + parent.width / 2, cy: parent.y + parent.height / 2, v: pv }, ...up]
				: up;
		}
		chainMemo.set(s.id, chain);
		return chain;
	};

	for (const s of shapes.values()) {
		const own = values.get(s.id);
		const chain = animatedChain(s);
		if (!own && chain.length === 0) continue;
		const v0 = own ?? NEUTRAL;
		const c0 = { x: s.x + s.width / 2, y: s.y + s.height / 2 };
		let c = { x: c0.x + v0.dx, y: c0.y + v0.dy };
		let rotate = v0.rotate;
		let scale = v0.scale;
		let opacity = v0.opacity;
		for (const a of chain) {
			c = through(c, a);
			rotate += a.v.rotate;
			scale *= a.v.scale;
			opacity *= a.v.opacity;
		}
		const total: AnimValues = { dx: c.x - c0.x, dy: c.y - c0.y, rotate, scale, opacity };
		if (isNeutral(total)) continue;
		if (total.opacity < HIDE_BELOW) {
			out.set(s.id, { hidden: true });
			continue;
		}
		const o: ShapeRenderOverride = {};
		const patch: NonNullable<ShapeRenderOverride["patch"]> = {};
		if (total.dx !== 0) patch.x = s.x + total.dx;
		if (total.dy !== 0) patch.y = s.y + total.dy;
		if (total.rotate !== 0) patch.rotation = (s.rotation ?? 0) + total.rotate;
		if (Object.keys(patch).length > 0) o.patch = patch;
		if (total.opacity !== 1) o.opacity = Math.min(1, Math.max(0, total.opacity));
		if (total.scale !== 1) o.scale = Math.max(0, total.scale);
		out.set(s.id, o);
	}
	return out;
}

// Sample keyframe tracks at a time. Pure.
import {
	ANIM_PROPS,
	type AnimationClip,
	type AnimValues,
	type CubicBezier,
	type EaseName,
	type Keyframe,
	NEUTRAL,
} from "./types.js";

const NAMED: Record<EaseName, CubicBezier> = {
	linear: [0, 0, 1, 1],
	"ease-in": [0.42, 0, 1, 1],
	"ease-out": [0, 0, 0.58, 1],
	"ease-in-out": [0.42, 0, 0.58, 1],
	"back-out": [0.34, 1.56, 0.64, 1],
};

/** CSS-style cubic-bezier timing function: progress 0…1 → eased progress. */
export function cubicBezier([x1, y1, x2, y2]: CubicBezier, p: number): number {
	if (p <= 0) return 0;
	if (p >= 1) return 1;
	if (x1 === y1 && x2 === y2) return p; // linear
	const bx = (t: number) => 3 * x1 * t * (1 - t) ** 2 + 3 * x2 * t * t * (1 - t) + t ** 3;
	const by = (t: number) => 3 * y1 * t * (1 - t) ** 2 + 3 * y2 * t * t * (1 - t) + t ** 3;
	// Solve bx(t) = p by bisection (monotonic in t for x1, x2 in [0, 1]).
	let lo = 0;
	let hi = 1;
	let t = p;
	for (let i = 0; i < 24; i++) {
		const x = bx(t);
		if (Math.abs(x - p) < 1e-5) break;
		if (x < p) lo = t;
		else hi = t;
		t = (lo + hi) / 2;
	}
	return by(t);
}

export function ease(e: Keyframe["ease"], p: number): number {
	const curve = e === undefined ? NAMED["ease-in-out"] : typeof e === "string" ? NAMED[e] : e;
	return cubicBezier(curve ?? NAMED["ease-in-out"], p);
}

/**
 * A track's value at `t` ms from the clip start. Before the first key its value
 * holds, after the last key the last value holds.
 */
export function sampleTrack(keys: readonly Keyframe[], t: number): number {
	const first = keys[0];
	if (!first) return Number.NaN;
	if (t <= first.t) return first.v;
	for (let i = 0; i < keys.length - 1; i++) {
		const a = keys[i] as Keyframe;
		const b = keys[i + 1] as Keyframe;
		if (t <= b.t) {
			const span = b.t - a.t;
			const p = span > 0 ? (t - a.t) / span : 1;
			return a.v + (b.v - a.v) * ease(a.ease, p);
		}
	}
	return (keys[keys.length - 1] as Keyframe).v;
}

/** Every property's value for one clip at `t` ms from its start (untouched props are neutral). */
export function sampleClip(clip: AnimationClip, t: number): AnimValues {
	const out = { ...NEUTRAL };
	for (const prop of ANIM_PROPS) {
		const keys = clip.tracks[prop];
		if (!keys || keys.length === 0) continue;
		const v = sampleTrack(keys, t);
		if (Number.isFinite(v)) out[prop] = v;
	}
	return out;
}

/** Combine two clips' values on one shape: offsets add, scale and opacity multiply. */
export function combineValues(a: AnimValues, b: AnimValues): AnimValues {
	return {
		dx: a.dx + b.dx,
		dy: a.dy + b.dy,
		rotate: a.rotate + b.rotate,
		scale: a.scale * b.scale,
		opacity: a.opacity * b.opacity,
	};
}

export function isNeutral(v: AnimValues): boolean {
	return v.dx === 0 && v.dy === 0 && v.rotate === 0 && v.scale === 1 && v.opacity === 1;
}

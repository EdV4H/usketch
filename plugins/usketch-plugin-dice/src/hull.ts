import {
	add,
	cross,
	dot,
	length,
	normalize,
	type Quat,
	quatFromAxisAngle,
	quatFromBasis,
	quatFromUnitVectors,
	quatMultiply,
	rotate,
	scale,
	sub,
	type Vec3,
} from "./math.js";
import type { DiceSpec } from "./spec.js";

/** A die's solid, built from its face planes. Pixels, in the die's own frame. */
export interface DiceHull {
	vertices: Vec3[];
	/** Vertex indices of each face, counter-clockwise seen from outside, in the spec's face order. */
	faces: number[][];
	/** Unit outward normal of each face. */
	normals: Vec3[];
	/** Center of each face. */
	centers: Vec3[];
	/** Distance from the center to the nearest face (resting height on a flat floor). */
	inradius: number;
	/** Distance from the center to the farthest corner. */
	radius: number;
}

const cache = new WeakMap<DiceSpec, DiceHull>();

/**
 * The convex solid bounded by `spec`'s face planes: every point where three
 * planes meet that is inside all the others is a corner. Cached per spec.
 */
export function diceHull(spec: DiceSpec): DiceHull {
	const hit = cache.get(spec);
	if (hit) return hit;
	const planes = spec.faces.map(([x, y, z, d]) => ({ n: normalize([x, y, z]), d }));
	const size = Math.max(...planes.map((p) => p.d));
	const eps = size * 1e-4;
	const vertices: Vec3[] = [];
	for (let i = 0; i < planes.length; i++) {
		for (let j = i + 1; j < planes.length; j++) {
			for (let k = j + 1; k < planes.length; k++) {
				const a = planes[i];
				const b = planes[j];
				const c = planes[k];
				if (!a || !b || !c) continue;
				const bc = cross(b.n, c.n);
				const det = dot(a.n, bc);
				if (Math.abs(det) < 1e-9) continue;
				const v = scale(
					add(add(scale(bc, a.d), scale(cross(c.n, a.n), b.d)), scale(cross(a.n, b.n), c.d)),
					1 / det,
				);
				if (planes.some((p) => dot(p.n, v) > p.d + eps)) continue;
				if (vertices.some((w) => length(sub(w, v)) < eps * 10)) continue;
				vertices.push(v);
			}
		}
	}
	const faces: number[][] = [];
	const centers: Vec3[] = [];
	for (const p of planes) {
		const on = vertices
			.map((v, i) => [v, i] as const)
			.filter(([v]) => Math.abs(dot(p.n, v) - p.d) < eps * 10);
		const center = scale(
			on.reduce<Vec3>((s, [v]) => add(s, v), [0, 0, 0]),
			1 / Math.max(1, on.length),
		);
		const first = on[0];
		const u = first ? normalize(sub(first[0], center)) : ([1, 0, 0] as Vec3);
		const w = cross(p.n, u);
		faces.push(
			on
				.map(([v, i]) => {
					const r = sub(v, center);
					return [Math.atan2(dot(r, w), dot(r, u)), i] as const;
				})
				.sort((x, y) => x[0] - y[0])
				.map(([, i]) => i),
		);
		centers.push(center);
	}
	const hull: DiceHull = {
		vertices,
		faces,
		normals: planes.map((p) => p.n),
		centers,
		inradius: Math.min(...planes.map((p) => p.d)),
		radius: Math.max(...vertices.map((v) => length(v))),
	};
	cache.set(spec, hull);
	return hull;
}

/** Which face of a die turned by `orientation` counts, and how squarely it lies (1 = flat). */
export interface FaceReading {
	index: number;
	label: string;
	/** Cosine between the face and the up (or down) direction. Below ~0.97 the die is leaning. */
	flat: number;
}

export function readFace(spec: DiceSpec, orientation: Quat): FaceReading {
	const hull = diceHull(spec);
	const sign = spec.read === "down" ? -1 : 1;
	let index = 0;
	let flat = -2;
	hull.normals.forEach((n, i) => {
		const y = rotate(orientation, n)[1] * sign;
		if (y > flat) {
			flat = y;
			index = i;
		}
	});
	return { index, label: spec.labels[index] ?? "", flat };
}

/** An orientation that shows face `index` (lying flat), turned `spin` radians about the vertical. */
export function orientationShowing(spec: DiceSpec, index: number, spin = 0): Quat {
	const n = diceHull(spec).normals[index] ?? [0, 1, 0];
	const want: Vec3 = spec.read === "down" ? [0, -1, 0] : [0, 1, 0];
	return quatMultiply(quatFromAxisAngle([0, 1, 0], spin), quatFromUnitVectors(n, want));
}

/** The index of the face with the highest value (a fresh die shows it). */
export function highestFace(spec: DiceSpec, value: (label: string) => number): number {
	let best = 0;
	spec.labels.forEach((label, i) => {
		const top = spec.labels[best];
		if (top === undefined || value(label) > value(top)) best = i;
	});
	return best;
}

/**
 * A turn of the die onto itself that brings face `from` to where face `to` is,
 * or `null` when the solid has none (it isn't that symmetric). Turning the
 * model by it changes which number shows without changing the solid, so a
 * recorded roll can be made to land on a chosen face.
 */
export function symmetryTurn(spec: DiceSpec, from: number, to: number): Quat | null {
	const hull = diceHull(spec);
	if (from === to) return [0, 0, 0, 1];
	const frame = (face: number, corner: number): Quat | null => {
		const n = hull.normals[face];
		const c = hull.centers[face];
		const v = hull.vertices[hull.faces[face]?.[corner] ?? -1];
		if (!n || !c || !v) return null;
		const e = normalize(sub(v, c));
		return quatFromBasis(e, cross(n, e), n);
	};
	const base = frame(from, 0);
	const corners = hull.faces[to]?.length ?? 0;
	if (!base || corners !== (hull.faces[from]?.length ?? -1)) return null;
	const inverse: Quat = [-base[0], -base[1], -base[2], base[3]];
	const tol = hull.radius * 0.02;
	for (let k = 0; k < corners; k++) {
		const target = frame(to, k);
		if (!target) continue;
		const turn = quatMultiply(target, inverse);
		const maps = hull.vertices.every((v) => {
			const moved = rotate(turn, v);
			return hull.vertices.some((w) => length(sub(w, moved)) < tol);
		});
		if (maps) return turn;
	}
	return null;
}

// Small vector / quaternion helpers (no three.js). Tuples so they can be stored
// in shape meta and synced as they are.

/** `[x, y, z]`. In the dice frame and the roll world, `y` points up off the board. */
export type Vec3 = readonly [number, number, number];
/** A unit quaternion `[x, y, z, w]`. */
export type Quat = readonly [number, number, number, number];

export const IDENTITY: Quat = [0, 0, 0, 1];

export const add = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale = (a: Vec3, k: number): Vec3 => [a[0] * k, a[1] * k, a[2] * k];
export const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: Vec3, b: Vec3): Vec3 => [
	a[1] * b[2] - a[2] * b[1],
	a[2] * b[0] - a[0] * b[2],
	a[0] * b[1] - a[1] * b[0],
];
export const length = (a: Vec3): number => Math.hypot(a[0], a[1], a[2]);
export function normalize(a: Vec3): Vec3 {
	const l = length(a);
	return l > 0 ? [a[0] / l, a[1] / l, a[2] / l] : [0, 0, 0];
}

export function quatNormalize(q: Quat): Quat {
	const l = Math.hypot(q[0], q[1], q[2], q[3]);
	return l > 0 ? [q[0] / l, q[1] / l, q[2] / l, q[3] / l] : IDENTITY;
}

/** `a * b`: rotate by `b`, then by `a`. */
export function quatMultiply(a: Quat, b: Quat): Quat {
	const [ax, ay, az, aw] = a;
	const [bx, by, bz, bw] = b;
	return [
		aw * bx + ax * bw + ay * bz - az * by,
		aw * by - ax * bz + ay * bw + az * bx,
		aw * bz + ax * by - ay * bx + az * bw,
		aw * bw - ax * bx - ay * by - az * bz,
	];
}

export const quatConjugate = (q: Quat): Quat => [-q[0], -q[1], -q[2], q[3]];

/** `v` rotated by `q`. */
export function rotate(q: Quat, v: Vec3): Vec3 {
	const [x, y, z, w] = q;
	// t = 2 * cross(q.xyz, v); v' = v + w * t + cross(q.xyz, t)
	const tx = 2 * (y * v[2] - z * v[1]);
	const ty = 2 * (z * v[0] - x * v[2]);
	const tz = 2 * (x * v[1] - y * v[0]);
	return [
		v[0] + w * tx + (y * tz - z * ty),
		v[1] + w * ty + (z * tx - x * tz),
		v[2] + w * tz + (x * ty - y * tx),
	];
}

export function quatFromAxisAngle(axis: Vec3, angle: number): Quat {
	const [x, y, z] = normalize(axis);
	const s = Math.sin(angle / 2);
	return [x * s, y * s, z * s, Math.cos(angle / 2)];
}

/** The shortest rotation taking unit vector `from` to unit vector `to`. */
export function quatFromUnitVectors(from: Vec3, to: Vec3): Quat {
	const r = dot(from, to) + 1;
	if (r < 1e-8) {
		// Opposite: turn half way round any axis perpendicular to `from`.
		const axis =
			Math.abs(from[0]) > Math.abs(from[2])
				? ([-from[1], from[0], 0] as const)
				: ([0, -from[2], from[1]] as const);
		return quatNormalize([axis[0], axis[1], axis[2], 0]);
	}
	const c = cross(from, to);
	return quatNormalize([c[0], c[1], c[2], r]);
}

/**
 * The rotation whose matrix has columns `cx`, `cy`, `cz` (an orthonormal,
 * right-handed basis).
 */
export function quatFromBasis(cx: Vec3, cy: Vec3, cz: Vec3): Quat {
	const [m00, m10, m20] = cx;
	const [m01, m11, m21] = cy;
	const [m02, m12, m22] = cz;
	const trace = m00 + m11 + m22;
	if (trace > 0) {
		const s = 0.5 / Math.sqrt(trace + 1);
		return quatNormalize([(m21 - m12) * s, (m02 - m20) * s, (m10 - m01) * s, 0.25 / s]);
	}
	if (m00 > m11 && m00 > m22) {
		const s = 2 * Math.sqrt(1 + m00 - m11 - m22);
		return quatNormalize([0.25 * s, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s]);
	}
	if (m11 > m22) {
		const s = 2 * Math.sqrt(1 + m11 - m00 - m22);
		return quatNormalize([(m01 + m10) / s, 0.25 * s, (m12 + m21) / s, (m02 - m20) / s]);
	}
	const s = 2 * Math.sqrt(1 + m22 - m00 - m11);
	return quatNormalize([(m02 + m20) / s, (m12 + m21) / s, 0.25 * s, (m10 - m01) / s]);
}

/** Spherical interpolation between two unit quaternions. */
export function quatSlerp(a: Quat, b: Quat, t: number): Quat {
	let [bx, by, bz, bw] = b;
	let cos = a[0] * bx + a[1] * by + a[2] * bz + a[3] * bw;
	if (cos < 0) {
		cos = -cos;
		bx = -bx;
		by = -by;
		bz = -bz;
		bw = -bw;
	}
	if (cos > 0.9995) {
		return quatNormalize([
			a[0] + (bx - a[0]) * t,
			a[1] + (by - a[1]) * t,
			a[2] + (bz - a[2]) * t,
			a[3] + (bw - a[3]) * t,
		]);
	}
	const theta = Math.acos(cos);
	const sin = Math.sin(theta);
	const ka = Math.sin((1 - t) * theta) / sin;
	const kb = Math.sin(t * theta) / sin;
	return [a[0] * ka + bx * kb, a[1] * ka + by * kb, a[2] * ka + bz * kb, a[3] * ka + bw * kb];
}

/** Whether `v` is a usable quaternion (four finite numbers, not all zero). */
export function isQuat(v: unknown): v is Quat {
	return (
		Array.isArray(v) &&
		v.length === 4 &&
		v.every((n) => typeof n === "number" && Number.isFinite(n)) &&
		Math.hypot(v[0], v[1], v[2], v[3]) > 1e-6
	);
}

/** Round to `digits` decimals (to keep synced numbers short). */
export const round = (n: number, digits: number): number => {
	const k = 10 ** digits;
	return Math.round(n * k) / k;
};

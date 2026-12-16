/** A 2D point as `[x, y]`. */
export type Pt = readonly [number, number];

/** Four corners in the order top-left, top-right, bottom-right, bottom-left. */
export type Quad = readonly [Pt, Pt, Pt, Pt];

/** A 3×3 projective transform, row-major, `h[8] === 1`. */
export type Homography = readonly number[];

/** The axis-aligned rectangle `w × h` as a {@link Quad}. */
export function rectQuad(w: number, h: number): Quad {
	return [
		[0, 0],
		[w, 0],
		[w, h],
		[0, h],
	];
}

/**
 * The homography that maps each point of `src` onto the same-index point of `dst`.
 * Solved directly (8 unknowns) with Gaussian elimination and partial pivoting.
 */
export function solveHomography(src: Quad, dst: Quad): Homography {
	const m: number[][] = [];
	for (let i = 0; i < 4; i++) {
		const [x, y] = src[i];
		const [u, v] = dst[i];
		m.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u]);
		m.push([0, 0, 0, x, y, 1, -v * x, -v * y, v]);
	}
	const n = 8;
	for (let c = 0; c < n; c++) {
		let p = c;
		for (let r = c + 1; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
		[m[c], m[p]] = [m[p], m[c]];
		const pivot = m[c][c];
		if (Math.abs(pivot) < 1e-12) throw new Error("degenerate quad");
		for (let r = 0; r < n; r++) {
			if (r === c) continue;
			const f = m[r][c] / pivot;
			if (f === 0) continue;
			for (let k = c; k <= n; k++) m[r][k] -= f * m[c][k];
		}
	}
	const h = m.map((row, i) => row[n] / row[i]);
	return [...h, 1];
}

/** Apply `h` to `(x, y)`. */
export function applyHomography(h: Homography, x: number, y: number): [number, number] {
	const d = h[6] * x + h[7] * y + h[8];
	return [(h[0] * x + h[1] * y + h[2]) / d, (h[3] * x + h[4] * y + h[5]) / d];
}

/**
 * Resample `src` (RGBA, `sw × sh`) into a new `w × h` RGBA image. `outToSrc` maps an
 * output pixel to the source pixel to read (bilinear). Pixels that fall outside the
 * source get alpha 0.
 */
export function warpRgba(
	src: Uint8ClampedArray,
	sw: number,
	sh: number,
	outToSrc: Homography,
	w: number,
	h: number,
): Uint8ClampedArray {
	const out = new Uint8ClampedArray(w * h * 4);
	const H = outToSrc;
	for (let y = 0; y < h; y++) {
		for (let x = 0; x < w; x++) {
			const d = H[6] * x + H[7] * y + H[8];
			const sx = (H[0] * x + H[1] * y + H[2]) / d;
			const sy = (H[3] * x + H[4] * y + H[5]) / d;
			const o = (y * w + x) * 4;
			if (!(sx >= 0 && sy >= 0 && sx < sw - 1 && sy < sh - 1)) continue;
			const x0 = sx | 0;
			const y0 = sy | 0;
			const fx = sx - x0;
			const fy = sy - y0;
			const i00 = (y0 * sw + x0) * 4;
			const i10 = i00 + 4;
			const i01 = i00 + sw * 4;
			const i11 = i01 + 4;
			for (let c = 0; c < 3; c++) {
				const a = src[i00 + c] + (src[i10 + c] - src[i00 + c]) * fx;
				const b = src[i01 + c] + (src[i11 + c] - src[i01 + c]) * fx;
				out[o + c] = a + (b - a) * fy;
			}
			out[o + 3] = 255;
		}
	}
	return out;
}

/** Map the inner rectangle of a `w × h` warp (inset per side) back through `outToSrc`. */
export function insetQuad(
	outToSrc: Homography,
	w: number,
	h: number,
	insets: { left: number; top: number; right: number; bottom: number },
): Quad {
	const { left, top, right, bottom } = insets;
	return [
		applyHomography(outToSrc, left, top),
		applyHomography(outToSrc, w - right, top),
		applyHomography(outToSrc, w - right, h - bottom),
		applyHomography(outToSrc, left, h - bottom),
	];
}

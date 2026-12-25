/**
 * インク（マーカーの線）の抜き出し。正面に直した板の画像から、板の明るさのムラ・反射を
 * 背景として引き、暗い所だけを 4 色（黒・赤・青・緑）に分ける。
 */

/** The marker colours a whiteboard has. Index + 1 is the label in {@link InkImage.labels}. */
export const INK_COLORS = ["black", "red", "blue", "green"] as const;
export type InkColor = (typeof INK_COLORS)[number];

/** Label value for "no ink". */
export const NO_INK = 0;

/** Per-pixel ink labels: 0 = none, 1..4 = {@link INK_COLORS}[label - 1]. */
export interface InkImage {
	width: number;
	height: number;
	labels: Uint8Array;
}

export interface ExtractInkOptions {
	/**
	 * How much darker than the board a pixel must be to count as ink, 0..1 (share of the
	 * board's brightness). Lower picks up fainter lines and more noise. Default 0.25.
	 */
	threshold?: number;
}

export const DEFAULT_INK_THRESHOLD = 0.25;

/** Board brightness (0..255) above which it counts as blown out. */
const GLARE_FROM = 225;
/** How much of the threshold is waived where the board is fully blown out. */
const GLARE_RELIEF = 0.6;
/** Ink must be at least this many grey levels darker than the board. */
const MIN_INK_LEVELS = 10;

function boxBlur(src: Float32Array, w: number, h: number, r: number, passes: number): Float32Array {
	let a = src;
	const tmp = new Float32Array(w * h);
	const span = 2 * r + 1;
	for (let p = 0; p < passes; p++) {
		const out = new Float32Array(w * h);
		for (let y = 0; y < h; y++) {
			const row = y * w;
			let acc = 0;
			for (let x = -r; x <= r; x++) acc += a[row + Math.min(w - 1, Math.max(0, x))];
			for (let x = 0; x < w; x++) {
				tmp[row + x] = acc / span;
				acc += a[row + Math.min(w - 1, x + r + 1)] - a[row + Math.max(0, x - r)];
			}
		}
		for (let x = 0; x < w; x++) {
			let acc = 0;
			for (let y = -r; y <= r; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
			for (let y = 0; y < h; y++) {
				out[y * w + x] = acc / span;
				acc += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
			}
		}
		a = out;
	}
	return a;
}

/** Writes one full-size row of the board colour into `r`, `g`, `b` (each `w` long). */
type BackgroundRows = (y: number, r: Float32Array, g: Float32Array, b: Float32Array) => void;

/**
 * The board's own colour (what it would look like with no ink), worked out at 1/4 size:
 * shrink 4× taking the brightest pixel, take the local maximum again (wider than a marker
 * line, so lines vanish) and blur. The returned function scales it back up one row at a
 * time (bilinear), so a caller that walks the image row by row never needs full-size planes.
 */
function backgroundRows(rgba: Uint8ClampedArray, w: number, h: number): BackgroundRows {
	const s = 4;
	const sw = Math.ceil(w / s);
	const sh = Math.ceil(h / s);
	const R = 3;
	// Bilinear lookup for scaling back up: the same for every channel, so work it out once.
	const xs0 = new Int32Array(w);
	const xs1 = new Int32Array(w);
	const xsA = new Float64Array(w);
	for (let x = 0; x < w; x++) {
		const fx = Math.min(sw - 1.001, Math.max(0, x / s));
		xs0[x] = fx | 0;
		xsA[x] = fx - xs0[x];
		xs1[x] = Math.min(sw - 1, xs0[x] + 1);
	}
	// Shrink: the brightest pixel of each s×s block, all three channels in one pass.
	const smalls = [new Float32Array(sw * sh), new Float32Array(sw * sh), new Float32Array(sw * sh)];
	const [smallR, smallG, smallB] = smalls;
	for (let y = 0; y < h; y++) {
		const srow = ((y / s) | 0) * sw;
		let i = y * w * 4;
		for (let x = 0; x < w; x++, i += 4) {
			const j = srow + ((x / s) | 0);
			if (rgba[i] > smallR[j]) smallR[j] = rgba[i];
			if (rgba[i + 1] > smallG[j]) smallG[j] = rgba[i + 1];
			if (rgba[i + 2] > smallB[j]) smallB[j] = rgba[i + 2];
		}
	}
	const rowMax = new Float32Array(sw * sh);
	const dil = new Float32Array(sw * sh);
	const blurred: Float32Array[] = [];
	for (let c = 0; c < 3; c++) {
		const small = smalls[c];
		// Local maximum over a (2R+1)² square, done as a row pass then a column pass (a
		// square's maximum is the maximum of its rows' maxima): 2·(2R+1) reads a pixel, not (2R+1)².
		for (let y = 0; y < sh; y++) {
			const row = y * sw;
			for (let x = 0; x < sw; x++) {
				let m = 0;
				for (let dx = -R; dx <= R; dx++) {
					const v = small[row + Math.min(sw - 1, Math.max(0, x + dx))];
					if (v > m) m = v;
				}
				rowMax[row + x] = m;
			}
		}
		for (let y = 0; y < sh; y++) {
			for (let x = 0; x < sw; x++) {
				let m = 0;
				for (let dy = -R; dy <= R; dy++) {
					const v = rowMax[Math.min(sh - 1, Math.max(0, y + dy)) * sw + x];
					if (v > m) m = v;
				}
				dil[y * sw + x] = m;
			}
		}
		blurred.push(boxBlur(dil, sw, sh, 4, 2));
	}
	// Small rows already scaled up along x, kept for the two small rows the current row sits
	// between (y0 and y0 + 1, so one slot each by parity). Four full-size rows share them,
	// and Float64 keeps the very values an all-at-once bilinear would compute.
	const slots = [0, 1].map(() => [new Float64Array(w), new Float64Array(w), new Float64Array(w)]);
	const slotY = [-1, -1];
	const widened = (sy: number): Float64Array[] => {
		const into = slots[sy & 1];
		if (slotY[sy & 1] === sy) return into;
		slotY[sy & 1] = sy;
		const row = sy * sw;
		for (let c = 0; c < 3; c++) {
			const src = blurred[c];
			const out = into[c];
			for (let x = 0; x < w; x++) {
				const ax = xsA[x];
				out[x] = src[row + xs0[x]] * (1 - ax) + src[row + xs1[x]] * ax;
			}
		}
		return into;
	};
	return (y, r, g, b) => {
		const fy = Math.min(sh - 1.001, Math.max(0, y / s));
		const y0 = fy | 0;
		const ay = fy - y0;
		const top = widened(y0);
		const bottom = widened(Math.min(sh - 1, y0 + 1));
		const outs = [r, g, b];
		for (let c = 0; c < 3; c++) {
			const t = top[c];
			const u = bottom[c];
			const out = outs[c];
			for (let x = 0; x < w; x++) out[x] = t[x] * (1 - ay) + u[x] * ay;
		}
	};
}

/**
 * The board's own colour at each pixel (RGB planes), i.e. what it would look like with no
 * ink. Shrink 4× taking the brightest pixel, take the local maximum again (wider than a
 * marker line, so lines vanish), blur, and scale back up.
 */
export function estimateBackground(
	rgba: Uint8ClampedArray,
	w: number,
	h: number,
): [Float32Array, Float32Array, Float32Array] {
	const planes: [Float32Array, Float32Array, Float32Array] = [
		new Float32Array(w * h),
		new Float32Array(w * h),
		new Float32Array(w * h),
	];
	const rows = backgroundRows(rgba, w, h);
	for (let y = 0; y < h; y++) {
		const row = (p: Float32Array) => p.subarray(y * w, (y + 1) * w);
		rows(y, row(planes[0]), row(planes[1]), row(planes[2]));
	}
	return planes;
}

/**
 * Label each pixel of a front-facing board image as no ink or one of the four marker
 * colours. Pixels with alpha 0 (outside the camera image) are no ink.
 */
export function extractInk(
	rgba: Uint8ClampedArray,
	w: number,
	h: number,
	opts: ExtractInkOptions = {},
): InkImage {
	const threshold = opts.threshold ?? DEFAULT_INK_THRESHOLD;
	const rows = backgroundRows(rgba, w, h);
	// One row of the board colour at a time: full-size planes would be 3 × w × h floats
	// written once and read once.
	const bgR = new Float32Array(w);
	const bgG = new Float32Array(w);
	const bgB = new Float32Array(w);
	const labels = new Uint8Array(w * h);
	for (let y = 0; y < h; y++) {
		rows(y, bgR, bgG, bgB);
		for (let x = 0; x < w; x++) {
			const i = y * w + x;
			if (rgba[i * 4 + 3] === 0) continue;
			// White-balance against the local board colour.
			const r = rgba[i * 4] / Math.max(1, bgR[x]);
			const g = rgba[i * 4 + 1] / Math.max(1, bgG[x]);
			const b = rgba[i * 4 + 2] / Math.max(1, bgB[x]);
			// Ink or not by brightness only. Cameras send colour at half resolution (4:2:0), so
			// the pixels next to a coloured line carry its colour on white brightness; going by
			// the darkest channel would make every coloured line a fat, noisy band.
			const lum = 0.299 * r + 0.587 * g + 0.114 * b;
			// Where the board is blown out (glare, over-exposure) a line only comes through as a
			// faint grey: ask for less contrast there, but at least a few grey levels so camera
			// noise on the white does not count.
			const bgLum = 0.299 * bgR[x] + 0.587 * bgG[x] + 0.114 * bgB[x];
			const glare = Math.min(1, Math.max(0, (bgLum - GLARE_FROM) / (255 - GLARE_FROM)));
			const need = threshold * (1 - GLARE_RELIEF * glare);
			if (1 - lum < need || bgLum * (1 - lum) < MIN_INK_LEVELS) continue;
			const mx = Math.max(r, g, b);
			const mn = Math.min(r, g, b);
			const sat = mx > 0 ? (mx - mn) / mx : 0;
			if (sat < 0.35 || lum < 0.2) {
				labels[i] = 1;
				continue;
			}
			let hue: number;
			if (mx === r) hue = ((g - b) / (mx - mn)) % 6;
			else if (mx === g) hue = (b - r) / (mx - mn) + 2;
			else hue = (r - g) / (mx - mn) + 4;
			hue = (hue * 60 + 360) % 360;
			if (hue < 30 || hue >= 300) labels[i] = 2;
			else if (hue < 170) labels[i] = 4;
			else labels[i] = 3;
		}
	}
	return { width: w, height: h, labels };
}

/**
 * How far in from each side of a warped board image the writing surface starts. The
 * corner detector tends to lock onto the outer edge of the board's frame; the frame is
 * a darker band along each side, so walk inward until the brightness reaches the board.
 * Returns 0 for a side with no such band.
 */
export function measureFrameInsets(
	rgba: Uint8ClampedArray,
	w: number,
	h: number,
	maxShare = 0.06,
): { left: number; top: number; right: number; bottom: number } {
	const lum = (x: number, y: number) => {
		const i = (y * w + x) * 4;
		return (rgba[i] + rgba[i + 1] + rgba[i + 2]) / 3;
	};
	const profile = (side: "left" | "top" | "right" | "bottom"): number[] => {
		const horizontal = side === "left" || side === "right";
		const depth = Math.max(4, Math.round((horizontal ? w : h) * maxShare * 2));
		const out: number[] = [];
		for (let d = 0; d < depth; d++) {
			const vals: number[] = [];
			if (horizontal) {
				const x = side === "left" ? d : w - 1 - d;
				for (let y = Math.round(h * 0.2); y < h * 0.8; y += 2) vals.push(lum(x, y));
			} else {
				const y = side === "top" ? d : h - 1 - d;
				for (let x = Math.round(w * 0.2); x < w * 0.8; x += 2) vals.push(lum(x, y));
			}
			vals.sort((a, b) => a - b);
			// Upper quartile: ink on the board does not pull it down.
			out.push(vals[(vals.length * 0.75) | 0] ?? 0);
		}
		return out;
	};
	const insets = { left: 0, top: 0, right: 0, bottom: 0 };
	for (const side of ["left", "top", "right", "bottom"] as const) {
		const p = profile(side);
		const board = p[p.length - 1];
		const edge = Math.min(...p.slice(0, 3));
		if (board - edge <= 25) continue;
		const mid = (board + edge) / 2;
		const limit = Math.round(p.length / 2);
		let inset = 0;
		for (let d = 0; d < limit; d++) if (p[d] < mid) inset = d + 1;
		insets[side] = inset;
	}
	return insets;
}

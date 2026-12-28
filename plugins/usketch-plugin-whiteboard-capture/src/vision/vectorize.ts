/**
 * インクの画素 → 線（中心線の折れ線＋太さ）。フリーハンドの Shape は「中心線と太さ」なので、
 * 輪郭を作るのではなく細線化してからたどる。
 *
 * 1. 太い塊（人・腕・影・マグネット）を「見えていない」として外す（マーカーの線は細い）
 * 2. 小さな点々を捨てる
 * 3. Zhang–Suen で細線化 → 端点・分岐点から線をたどる → 向きが続く線をつなぐ → 間引く
 * 4. 太さは距離変換の中央値、色は線の上のラベルの多数決
 */
import { INK_COLORS, type InkColor, type InkImage } from "./ink.js";

/** One traced line, in pixels of the board image. */
export interface InkStroke {
	color: InkColor;
	/** Line width in board-image pixels. */
	width: number;
	points: [number, number][];
}

export interface VectorizeOptions {
	/** Half-width (px) above which a dark region is not ink but a person / shadow. Default 9. */
	maxInkHalfWidth?: number;
	/** Ink blobs with fewer pixels are noise. Default 12. */
	minArea?: number;
	/** Lines shorter than this (px) are dropped. Default 8. */
	minLength?: number;
	/** Simplification tolerance (px). Default 1. */
	tolerance?: number;
}

export interface VectorizeResult {
	strokes: InkStroke[];
	/** 1 where the board could not be seen (a person or other blob in front of it). */
	unseen: Uint8Array;
}

/** 8-neighbour offsets; index `k` and `7 - k` point in opposite directions. */
function neighbours(w: number): number[] {
	return [-w - 1, -w, -w + 1, -1, 1, w - 1, w, w + 1];
}

/**
 * Chamfer (3-4) distance from each foreground pixel to the nearest background pixel, in px.
 * With `outsideIsBackground` (default) the area beyond the image counts as background.
 */
export function distanceTransform(
	mask: Uint8Array,
	w: number,
	h: number,
	outsideIsBackground = true,
): Float32Array {
	const INF = 1e9;
	const edge = outsideIsBackground ? 3 : INF;
	const d = new Float32Array(w * h);
	for (let i = 0; i < w * h; i++) d[i] = mask[i] ? INF : 0;
	for (let y = 0; y < h; y++) {
		for (let x = 0; x < w; x++) {
			const i = y * w + x;
			if (!d[i]) continue;
			let v = d[i];
			if (x > 0) v = Math.min(v, d[i - 1] + 3);
			else v = Math.min(v, edge);
			if (y > 0) {
				v = Math.min(v, d[i - w] + 3);
				if (x > 0) v = Math.min(v, d[i - w - 1] + 4);
				if (x < w - 1) v = Math.min(v, d[i - w + 1] + 4);
			} else v = Math.min(v, edge);
			d[i] = v;
		}
	}
	for (let y = h - 1; y >= 0; y--) {
		for (let x = w - 1; x >= 0; x--) {
			const i = y * w + x;
			if (!d[i]) continue;
			let v = d[i];
			if (x < w - 1) v = Math.min(v, d[i + 1] + 3);
			else v = Math.min(v, edge);
			if (y < h - 1) {
				v = Math.min(v, d[i + w] + 3);
				if (x < w - 1) v = Math.min(v, d[i + w + 1] + 4);
				if (x > 0) v = Math.min(v, d[i + w - 1] + 4);
			} else v = Math.min(v, edge);
			d[i] = v;
		}
	}
	for (let i = 0; i < w * h; i++) d[i] /= 3;
	return d;
}

/**
 * Remove 8-connected components smaller than `minArea` pixels (in place).
 *
 * Each component is flood-filled into one `Int32Array` queue (breadth-first), so the
 * filled run `queue[0..tail)` is the component itself: no per-pixel array pushes and
 * no second list to clear from.
 */
export function dropSmallComponents(mask: Uint8Array, w: number, h: number, minArea: number): void {
	const n = w * h;
	const seen = new Uint8Array(n);
	const queue = new Int32Array(n);
	for (let i = 0; i < n; i++) {
		if (!mask[i] || seen[i]) continue;
		seen[i] = 1;
		queue[0] = i;
		let head = 0;
		let tail = 1;
		while (head < tail) {
			const p = queue[head++];
			const x = p % w;
			const y = (p - x) / w;
			const x0 = x > 0 ? -1 : 0;
			const x1 = x < w - 1 ? 1 : 0;
			const y0 = y > 0 ? -1 : 0;
			const y1 = y < h - 1 ? 1 : 0;
			for (let dy = y0; dy <= y1; dy++) {
				const row = p + dy * w;
				for (let dx = x0; dx <= x1; dx++) {
					const q = row + dx;
					if (mask[q] && !seen[q]) {
						seen[q] = 1;
						queue[tail++] = q;
					}
				}
			}
		}
		if (tail < minArea) for (let k = 0; k < tail; k++) mask[queue[k]] = 0;
	}
}

/**
 * Zhang–Suen's test as a table: entry `n` (bit k = neighbour P(k+2), clockwise from the
 * one above) has bit 0 set when the pixel goes in the first sub-step, bit 1 in the second.
 */
const THIN_REMOVABLE = (() => {
	const table = new Uint8Array(256);
	for (let n = 0; n < 256; n++) {
		const [p2, p3, p4, p5, p6, p7, p8, p9] = Array.from({ length: 8 }, (_, k) => (n >> k) & 1);
		const b = p2 + p3 + p4 + p5 + p6 + p7 + p8 + p9;
		if (b < 2 || b > 6) continue;
		const ring = [p2, p3, p4, p5, p6, p7, p8, p9, p2];
		let a = 0;
		for (let k = 0; k < 8; k++) if (!ring[k] && ring[k + 1]) a++;
		if (a !== 1) continue;
		if (!(p2 && p4 && p6) && !(p4 && p6 && p8)) table[n] |= 1;
		if (!(p2 && p4 && p8) && !(p2 && p6 && p8)) table[n] |= 2;
	}
	return table;
})();

/** Zhang–Suen thinning. Returns a new mask, 1 on the one-pixel-wide skeleton. */
export function thin(mask: Uint8Array, w: number, h: number): Uint8Array {
	const m = new Uint8Array(w * h);
	let active: number[] = [];
	for (let i = 0; i < w * h; i++) {
		if (!mask[i]) continue;
		const x = i % w;
		const y = (i / w) | 0;
		// The border row/column never has all 8 neighbours; keep it out of the skeleton.
		if (x === 0 || y === 0 || x === w - 1 || y === h - 1) continue;
		m[i] = 1;
		active.push(i);
	}
	const del: number[] = [];
	let changed = true;
	while (changed) {
		changed = false;
		for (let step = 0; step < 2; step++) {
			del.length = 0;
			const bit = 1 << step;
			for (const i of active) {
				if (!m[i]) continue;
				const around =
					m[i - w] |
					(m[i - w + 1] << 1) |
					(m[i + 1] << 2) |
					(m[i + w + 1] << 3) |
					(m[i + w] << 4) |
					(m[i + w - 1] << 5) |
					(m[i - 1] << 6) |
					(m[i - w - 1] << 7);
				if (THIN_REMOVABLE[around] & bit) del.push(i);
			}
			if (del.length) changed = true;
			for (const i of del) m[i] = 0;
		}
		active = active.filter((i) => m[i]);
	}
	return m;
}

/**
 * Follow a skeleton into polylines that run between end points / junctions (and closed
 * loops). Each skeleton edge is used once.
 */
export function traceSkeleton(skel: Uint8Array, w: number, h: number): [number, number][][] {
	const nb = neighbours(w);
	// m-adjacency: a diagonal neighbour only links when neither of the two pixels between
	// them is set. Otherwise every staircase step would look like a junction.
	const linked = (i: number, k: number): boolean => {
		if (!skel[i + nb[k]]) return false;
		const between = DIAGONAL_BETWEEN[k];
		return !between || (!skel[i + nb[between[0]]] && !skel[i + nb[between[1]]]);
	};
	const deg = new Uint8Array(w * h);
	const pixels: number[] = [];
	for (let i = 0; i < w * h; i++) {
		if (!skel[i]) continue;
		let d = 0;
		for (let k = 0; k < 8; k++) if (linked(i, k)) d++;
		deg[i] = d;
		pixels.push(i);
	}
	// Bit k of used[i] = the edge from i towards nb[k] has been walked.
	const used = new Uint8Array(w * h);
	const markEdge = (p: number, k: number) => {
		used[p] |= 1 << k;
		used[p + nb[k]] |= 1 << (7 - k);
	};
	const isNode = (i: number) => deg[i] !== 2;
	const lines: number[][] = [];
	const walk = (start: number, k0: number) => {
		const pts = [start];
		markEdge(start, k0);
		let cur = start + nb[k0];
		while (true) {
			pts.push(cur);
			if (isNode(cur)) break;
			let next = -1;
			for (let k = 0; k < 8; k++) {
				if (used[cur] & (1 << k)) continue;
				if (linked(cur, k)) {
					next = k;
					break;
				}
			}
			if (next < 0) break;
			markEdge(cur, next);
			cur += nb[next];
		}
		lines.push(pts);
	};
	for (const pass of [true, false]) {
		for (const i of pixels) {
			if (isNode(i) !== pass) continue;
			for (let k = 0; k < 8; k++) {
				if (used[i] & (1 << k)) continue;
				if (linked(i, k)) walk(i, k);
			}
		}
	}
	// A lone pixel (no links) is a dot; keep it as a zero-length line.
	for (const i of pixels) if (deg[i] === 0) lines.push([i]);
	return lines.map((l) => l.map((i) => [i % w, (i / w) | 0] as [number, number]));
}

/** For each diagonal direction index, the two orthogonal directions between it. */
const DIAGONAL_BETWEEN: Record<number, readonly [number, number] | undefined> = {
	0: [1, 3],
	2: [1, 4],
	5: [3, 6],
	7: [4, 6],
};

/**
 * Drop short side branches ("spurs") that thinning leaves where a thick line bends or
 * ends: a line with one free end and the other at a junction, shorter than
 * `maxLength(junction)`.
 */
export function pruneSpurs(
	lines: [number, number][][],
	maxLength: (x: number, y: number) => number,
): [number, number][][] {
	const key = (p: [number, number]) => p[0] * 65536 + p[1];
	const ends = new Map<number, number>();
	for (const l of lines) {
		if (l.length < 2) continue;
		for (const p of [l[0], l[l.length - 1]]) ends.set(key(p), (ends.get(key(p)) ?? 0) + 1);
	}
	return lines.filter((l) => {
		if (l.length < 2) return true;
		const a = l[0];
		const b = l[l.length - 1];
		const na = ends.get(key(a)) ?? 0;
		const nb = ends.get(key(b)) ?? 0;
		let junction: [number, number] | null = null;
		if (na === 1 && nb >= 3) junction = b;
		else if (nb === 1 && na >= 3) junction = a;
		if (!junction) return true;
		return polylineLength(l) >= maxLength(junction[0], junction[1]);
	});
}

/**
 * Join lines whose ends touch (within `gap` px) and carry on in about the same direction
 * (turn of at most `maxTurnDeg`). Pairs the straightest continuations first.
 */
export function joinPolylines(
	lines: [number, number][][],
	gap = 2,
	maxTurnDeg = 60,
): [number, number][][] {
	const L = lines.filter((l) => l.length >= 2);
	interface End {
		id: number;
		li: number;
		at: 0 | 1;
		p: [number, number];
		dir: [number, number];
	}
	const ends: End[] = [];
	const grid = new Map<number, End[]>();
	const cellKey = (x: number, y: number) => Math.floor(x / gap) * 100003 + Math.floor(y / gap);
	L.forEach((l, li) => {
		for (const at of [0, 1] as const) {
			const k = Math.min(6, l.length - 1);
			const a = at === 0 ? l[0] : l[l.length - 1];
			const b = at === 0 ? l[k] : l[l.length - 1 - k];
			const n = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1;
			const e: End = { id: ends.length, li, at, p: a, dir: [(a[0] - b[0]) / n, (a[1] - b[1]) / n] };
			ends.push(e);
			const key = cellKey(a[0], a[1]);
			const list = grid.get(key);
			if (list) list.push(e);
			else grid.set(key, [e]);
		}
	});
	const cosMin = Math.cos((maxTurnDeg * Math.PI) / 180);
	const pairs: [number, End, End][] = [];
	for (const e of ends) {
		const cx = Math.floor(e.p[0] / gap);
		const cy = Math.floor(e.p[1] / gap);
		for (let dy = -1; dy <= 1; dy++) {
			for (let dx = -1; dx <= 1; dx++) {
				const list = grid.get((cx + dx) * 100003 + (cy + dy));
				if (!list) continue;
				for (const f of list) {
					if (f.id <= e.id || f.li === e.li) continue;
					if (Math.abs(f.p[0] - e.p[0]) + Math.abs(f.p[1] - e.p[1]) > gap) continue;
					// Outward directions are opposite for a smooth continuation.
					const c = -(e.dir[0] * f.dir[0] + e.dir[1] * f.dir[1]);
					if (c >= cosMin) pairs.push([c, e, f]);
				}
			}
		}
	}
	pairs.sort((a, b) => b[0] - a[0]);
	const mate = new Map<number, End>();
	for (const [, e, f] of pairs) {
		if (mate.has(e.id) || mate.has(f.id)) continue;
		mate.set(e.id, f);
		mate.set(f.id, e);
	}
	const endOf = (li: number, at: 0 | 1) => ends[li * 2 + at];
	const done = new Uint8Array(L.length);
	const out: [number, number][][] = [];
	for (let start = 0; start < L.length; start++) {
		if (done[start]) continue;
		// Walk backwards to the head of the chain (stop on a loop).
		let li = start;
		let at: 0 | 1 = 0;
		const seen = new Set([li]);
		while (true) {
			const m = mate.get(endOf(li, at).id);
			if (!m || seen.has(m.li) || done[m.li]) break;
			li = m.li;
			at = m.at === 0 ? 1 : 0;
			seen.add(li);
		}
		let chain: [number, number][] = [];
		let cur = li;
		let from: 0 | 1 = at;
		while (!done[cur]) {
			done[cur] = 1;
			const seg = from === 0 ? L[cur] : L[cur].slice().reverse();
			chain = chain.length ? chain.concat(seg.slice(1)) : seg.slice();
			const m = mate.get(endOf(cur, from === 0 ? 1 : 0).id);
			if (!m || done[m.li]) break;
			cur = m.li;
			from = m.at;
		}
		out.push(chain);
	}
	return out;
}

/** Ramer–Douglas–Peucker simplification (keeps both ends). */
export function simplifyPolyline(pts: [number, number][], tolerance: number): [number, number][] {
	if (pts.length < 3 || tolerance <= 0) return pts;
	const keep = new Uint8Array(pts.length);
	keep[0] = 1;
	keep[pts.length - 1] = 1;
	const stack: [number, number][] = [[0, pts.length - 1]];
	while (stack.length) {
		const [a, b] = stack.pop() as [number, number];
		const [ax, ay] = pts[a];
		const [bx, by] = pts[b];
		const dx = bx - ax;
		const dy = by - ay;
		const len = Math.hypot(dx, dy);
		let maxD = 0;
		let idx = -1;
		for (let i = a + 1; i < b; i++) {
			const [px, py] = pts[i];
			const d =
				len > 0
					? Math.abs(dy * px - dx * py + bx * ay - by * ax) / len
					: Math.hypot(px - ax, py - ay);
			if (d > maxD) {
				maxD = d;
				idx = i;
			}
		}
		if (idx >= 0 && maxD > tolerance) {
			keep[idx] = 1;
			stack.push([a, idx], [idx, b]);
		}
	}
	return pts.filter((_, i) => keep[i]);
}

function polylineLength(p: [number, number][]): number {
	let s = 0;
	for (let i = 1; i < p.length; i++) s += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
	return s;
}

/** Turn an {@link InkImage} into strokes. */
export function vectorizeInk(ink: InkImage, opts: VectorizeOptions = {}): VectorizeResult {
	const { width: w, height: h, labels } = ink;
	const maxHalf = opts.maxInkHalfWidth ?? 9;
	const minArea = opts.minArea ?? 12;
	const minLength = opts.minLength ?? 8;
	const tolerance = opts.tolerance ?? 1;

	const mask = new Uint8Array(w * h);
	for (let i = 0; i < w * h; i++) mask[i] = labels[i] ? 1 : 0;
	const dist = distanceTransform(mask, w, h);

	// Blobs: grow every too-thick core by its own reach and call it unseen. Only those
	// pixels go, so a line that touches the person stays.
	const unseen = new Uint8Array(w * h);
	const notCore = new Uint8Array(w * h);
	let anyCore = false;
	for (let i = 0; i < w * h; i++) {
		if (dist[i] > maxHalf) anyCore = true;
		else notCore[i] = 1;
	}
	if (anyCore) {
		const toCore = distanceTransform(notCore, w, h, false);
		const reach = maxHalf * 2.5 + 4;
		for (let i = 0; i < w * h; i++) {
			if (toCore[i] <= reach) {
				unseen[i] = 1;
				mask[i] = 0;
			}
		}
	}
	dropSmallComponents(mask, w, h, minArea);

	const skel = thin(mask, w, h);
	const traced = pruneSpurs(traceSkeleton(skel, w, h), (x, y) => dist[y * w + x] * 2 + 2);
	const lines = joinPolylines(traced);
	const nb = neighbours(w);
	const strokes: InkStroke[] = [];
	// A line that runs only along the edges of the image (a side, or round a corner) is what
	// is left of the board's frame.
	const margin = Math.max(3, Math.round(Math.max(w, h) * 0.012));
	const alongEdge = (line: [number, number][]) =>
		line.every(([x, y]) => x < margin || y < margin || x >= w - margin || y >= h - margin);
	for (const line of lines) {
		if (polylineLength(line) < minLength || alongEdge(line)) continue;
		const votes = [0, 0, 0, 0, 0];
		const widths: number[] = [];
		for (const [x, y] of line) {
			const i = y * w + x;
			let label = labels[i];
			if (!label) for (const o of nb) if (labels[i + o]) label = labels[i + o];
			if (label) votes[label]++;
			widths.push(dist[i]);
		}
		let best = 1;
		for (let k = 2; k < votes.length; k++) if (votes[k] > votes[best]) best = k;
		widths.sort((a, b) => a - b);
		const width = Math.max(1, widths[(widths.length / 2) | 0] * 2);
		strokes.push({
			color: INK_COLORS[best - 1],
			width,
			points: simplifyPolyline(line, tolerance),
		});
	}
	return { strokes, unseen };
}

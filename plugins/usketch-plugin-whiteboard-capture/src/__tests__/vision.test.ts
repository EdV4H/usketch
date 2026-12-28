import { describe, expect, it } from "vitest";
import {
	applyHomography,
	insetQuad,
	type Quad,
	rectQuad,
	solveHomography,
	warpRgba,
} from "../vision/homography.js";
import { estimateBackground, extractInk, measureFrameInsets } from "../vision/ink.js";
import { boardImageSize, processBoardFrame, refineCorners } from "../vision/pipeline.js";
import {
	dropSmallComponents,
	joinPolylines,
	simplifyPolyline,
	thin,
	traceSkeleton,
	vectorizeInk,
} from "../vision/vectorize.js";
import { blank, cameraView, fillRect, line } from "./helpers.js";

const BLACK: [number, number, number] = [25, 25, 30];
const RED: [number, number, number] = [205, 40, 40];
const BLUE: [number, number, number] = [35, 70, 200];
const GREEN: [number, number, number] = [30, 150, 70];

describe("homography", () => {
	it("maps each source corner onto its destination", () => {
		const src: Quad = [
			[10, 20],
			[300, 5],
			[320, 210],
			[0, 190],
		];
		const h = solveHomography(src, rectQuad(400, 200));
		const dst = rectQuad(400, 200);
		for (let i = 0; i < 4; i++) {
			const [x, y] = applyHomography(h, ...src[i]);
			expect(x).toBeCloseTo(dst[i][0], 6);
			expect(y).toBeCloseTo(dst[i][1], 6);
		}
	});

	it("throws on a degenerate quad", () => {
		expect(() =>
			solveHomography(
				[
					[0, 0],
					[0, 0],
					[0, 0],
					[0, 0],
				],
				rectQuad(1, 1),
			),
		).toThrow();
	});

	it("warps with the identity unchanged", () => {
		const img = blank(8, 6);
		img.data.set([10, 20, 30, 255], (2 * 8 + 3) * 4);
		const out = warpRgba(img.data, 8, 6, solveHomography(rectQuad(8, 6), rectQuad(8, 6)), 8, 6);
		expect([...out.slice((2 * 8 + 3) * 4, (2 * 8 + 3) * 4 + 4)]).toEqual([10, 20, 30, 255]);
	});

	it("insets a quad through the homography", () => {
		const h = solveHomography(rectQuad(100, 50), rectQuad(200, 100));
		const q = insetQuad(h, 100, 50, { left: 10, top: 5, right: 10, bottom: 5 });
		expect(q[0][0]).toBeCloseTo(20);
		expect(q[0][1]).toBeCloseTo(10);
		expect(q[2][0]).toBeCloseTo(180);
		expect(q[2][1]).toBeCloseTo(90);
	});
});

describe("extractInk", () => {
	it("labels the four marker colours and ignores uneven lighting", () => {
		const img = blank(200, 100);
		// Lighting falls off to the left.
		for (let y = 0; y < 100; y++)
			for (let x = 0; x < 200; x++) {
				const k = 0.7 + 0.3 * (x / 200);
				const i = (y * 200 + x) * 4;
				for (let c = 0; c < 3; c++) img.data[i + c] = img.data[i + c] * k;
			}
		line(img, [20, 20], [60, 20], 4, BLACK);
		line(img, [20, 50], [60, 50], 4, RED);
		line(img, [120, 20], [180, 20], 4, BLUE);
		line(img, [120, 50], [180, 50], 4, GREEN);
		const { labels } = extractInk(img.data, 200, 100);
		expect(labels[20 * 200 + 40]).toBe(1);
		expect(labels[50 * 200 + 40]).toBe(2);
		expect(labels[20 * 200 + 150]).toBe(3);
		expect(labels[50 * 200 + 150]).toBe(4);
		// The dim left edge of a clean board is not ink.
		expect(labels[80 * 200 + 2]).toBe(0);
	});

	it("leaves faint ghost marks out", () => {
		const img = blank(100, 60);
		line(img, [10, 30], [90, 30], 5, [235, 235, 233]);
		const { labels } = extractInk(img.data, 100, 60);
		expect(labels.some((l) => l !== 0)).toBe(false);
	});

	it("finds the frame band on each side", () => {
		const img = blank(200, 100);
		fillRect(img, 0, 0, 200, 6, [150, 150, 150]);
		fillRect(img, 0, 94, 200, 100, [150, 150, 150]);
		fillRect(img, 0, 0, 8, 100, [150, 150, 150]);
		const insets = measureFrameInsets(img.data, 200, 100);
		expect(insets).toEqual({ left: 8, top: 6, right: 0, bottom: 6 });
	});
});

describe("estimateBackground", () => {
	it("keeps a flat board flat, also when its size is not a multiple of 4", () => {
		for (const [w, h] of [
			[5, 7],
			[37, 22],
		]) {
			const planes = estimateBackground(blank(w, h, [200, 150, 90]).data, w, h);
			planes.forEach((plane, c) => {
				for (const v of plane) expect(v).toBeCloseTo([200, 150, 90][c], 3);
			});
		}
	});

	it("scales back up smoothly row by row: a board that darkens downwards keeps darkening", () => {
		const [w, h] = [37, 91];
		const img = blank(w, h, [0, 0, 0]);
		for (let y = 0; y < h; y++)
			for (let x = 0; x < w; x++) img.data.fill(250 - 2 * y, (y * w + x) * 4, (y * w + x) * 4 + 3);
		const [bg] = estimateBackground(img.data, w, h);
		for (let y = 1; y < h; y++) {
			for (let x = 0; x < w; x++) expect(bg[y * w + x]).toBe(bg[y * w]);
			// Away from the clamped top and bottom edges every row is a little darker than the
			// one above, also inside a 4-row block (bilinear, not stepped).
			if (y >= 16 && y < h - 16) expect(bg[y * w]).toBeLessThan(bg[(y - 1) * w]);
			else expect(bg[y * w]).toBeLessThanOrEqual(bg[(y - 1) * w]);
		}
	});

	it("spreads one bright pixel over a square (local max ±3, then blur ±8, in 4× steps)", () => {
		// 123 px = 31 small pixels (the last block is cut short). Peak at small (15, 15).
		const img = blank(123, 123, [40, 40, 40]);
		img.data.set([250, 250, 250, 255], (60 * 123 + 60) * 4);
		const [bg] = estimateBackground(img.data, 123, 123);
		const at = (dx: number, dy: number) => bg[(60 + dy * 4) * 123 + 60 + dx * 4];
		// Reach 3 + 8 = 11 small pixels in every direction, diagonals included.
		for (const [dx, dy] of [
			[11, 0],
			[0, -11],
			[11, 11],
			[-11, 11],
		])
			expect(at(dx, dy)).toBeGreaterThan(40.01);
		for (const [dx, dy] of [
			[12, 0],
			[0, 12],
			[12, 12],
			[-12, -5],
		])
			expect(at(dx, dy)).toBeCloseTo(40, 3);
	});
});

/** Zhang–Suen written out the textbook way: every pixel, both sub-steps, until no change. */
function thinReference(mask: Uint8Array, w: number, h: number): Uint8Array {
	const m = new Uint8Array(w * h);
	for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) m[y * w + x] = mask[y * w + x];
	for (let changed = true; changed; ) {
		changed = false;
		for (const step of [0, 1]) {
			const del: number[] = [];
			for (let i = 0; i < w * h; i++) {
				if (!m[i]) continue;
				const [p2, p3, p4, p5, p6, p7, p8, p9] = [-w, -w + 1, 1, w + 1, w, w - 1, -1, -w - 1].map(
					(o) => m[i + o],
				);
				const ring = [p2, p3, p4, p5, p6, p7, p8, p9, p2];
				const b = p2 + p3 + p4 + p5 + p6 + p7 + p8 + p9;
				const a = ring.slice(0, 8).filter((v, k) => !v && ring[k + 1]).length;
				const c1 = step === 0 ? p2 && p4 && p6 : p2 && p4 && p8;
				const c2 = step === 0 ? p4 && p6 && p8 : p2 && p6 && p8;
				if (b >= 2 && b <= 6 && a === 1 && !c1 && !c2) del.push(i);
			}
			for (const i of del) m[i] = 0;
			if (del.length) changed = true;
		}
	}
	return m;
}

describe("vectorize", () => {
	it("thins exactly like the textbook Zhang–Suen (random blobs and noise)", () => {
		let seed = 1;
		const rnd = () => {
			seed = (seed * 1103515245 + 12345) & 0x7fffffff;
			return seed / 0x7fffffff;
		};
		for (const [w, h] of [
			[3, 3],
			[9, 6],
			[40, 31],
			[97, 64],
		]) {
			for (let t = 0; t < 6; t++) {
				const mask = new Uint8Array(w * h);
				const density = t % 2 ? 0.5 + rnd() * 0.4 : 0;
				for (let i = 0; i < w * h; i++) if (rnd() < density) mask[i] = 1;
				for (let n = 0; n < (t % 2 ? 0 : 1 + rnd() * 8); n++) {
					const [cx, cy, r] = [rnd() * w, rnd() * h, 1 + rnd() * 9];
					for (let y = 0; y < h; y++)
						for (let x = 0; x < w; x++)
							if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) mask[y * w + x] = 1;
				}
				expect(Array.from(thin(mask, w, h))).toEqual(Array.from(thinReference(mask, w, h)));
			}
		}
	});

	it("drops exactly the 8-connected components under minArea (random masks)", () => {
		let seed = 3;
		const rnd = () => {
			seed = (seed * 1103515245 + 12345) & 0x7fffffff;
			return seed / 0x7fffffff;
		};
		for (const [w, h] of [
			[1, 1],
			[1, 9],
			[9, 1],
			[23, 17],
			[64, 40],
		]) {
			for (let t = 0; t < 8; t++) {
				const mask = new Uint8Array(w * h);
				const density = 0.1 + rnd() * 0.5;
				for (let i = 0; i < w * h; i++) if (rnd() < density) mask[i] = 1;
				const minArea = 1 + Math.floor(rnd() * 12);
				// Reference: label each pixel with its component's size by a plain flood fill.
				const size = new Array<number>(w * h).fill(0);
				for (let i = 0; i < w * h; i++) {
					if (!mask[i] || size[i]) continue;
					const comp = [i];
					size[i] = -1;
					for (let k = 0; k < comp.length; k++) {
						const [x, y] = [comp[k] % w, Math.floor(comp[k] / w)];
						for (let dy = -1; dy <= 1; dy++)
							for (let dx = -1; dx <= 1; dx++) {
								const [X, Y] = [x + dx, y + dy];
								const q = Y * w + X;
								if (X >= 0 && X < w && Y >= 0 && Y < h && mask[q] && !size[q]) {
									size[q] = -1;
									comp.push(q);
								}
							}
					}
					for (const p of comp) size[p] = comp.length;
				}
				const expected = Array.from(mask, (v, i) => (v && size[i] >= minArea ? 1 : 0));
				dropSmallComponents(mask, w, h, minArea);
				expect(Array.from(mask)).toEqual(expected);
			}
		}
	});

	it("thins a thick line to one polyline with its width", () => {
		const img = blank(120, 40);
		line(img, [10, 20], [110, 20], 7, BLACK);
		const ink = extractInk(img.data, 120, 40);
		const { strokes } = vectorizeInk(ink);
		expect(strokes).toHaveLength(1);
		const s = strokes[0];
		expect(s.color).toBe("black");
		expect(s.width).toBeGreaterThan(5);
		expect(s.width).toBeLessThan(10);
		// A straight line simplifies to its two ends.
		expect(s.points).toHaveLength(2);
		const xs = s.points.map((p) => p[0]).sort((a, b) => a - b);
		expect(xs[0]).toBeLessThan(16);
		expect(xs[1]).toBeGreaterThan(104);
	});

	it("keeps a corner as one line", () => {
		const img = blank(100, 100);
		line(img, [10, 10], [80, 10], 5, RED);
		line(img, [80, 10], [80, 80], 5, RED);
		const { strokes } = vectorizeInk(extractInk(img.data, 100, 100));
		expect(strokes).toHaveLength(1);
		expect(strokes[0].color).toBe("red");
		expect(strokes[0].points.length).toBeGreaterThanOrEqual(3);
	});

	it("drops a person-sized blob but keeps the ink touching it", () => {
		const img = blank(300, 120);
		line(img, [10, 60], [200, 60], 5, BLACK);
		fillRect(img, 200, 0, 290, 120, [40, 50, 110]);
		const { strokes, unseen } = vectorizeInk(extractInk(img.data, 300, 120));
		expect(unseen[60 * 300 + 250]).toBe(1);
		expect(strokes.length).toBeGreaterThanOrEqual(1);
		const left = Math.min(...strokes.flatMap((s) => s.points.map((p) => p[0])));
		expect(left).toBeLessThan(20);
		// Nothing traced inside the blob.
		for (const s of strokes) for (const [x] of s.points) expect(x).toBeLessThan(200);
	});

	it("drops specks", () => {
		const img = blank(60, 60);
		fillRect(img, 30, 30, 32, 32, BLACK);
		expect(vectorizeInk(extractInk(img.data, 60, 60)).strokes).toHaveLength(0);
	});

	it("traces a closed loop", () => {
		const mask = new Uint8Array(20 * 20);
		for (let x = 5; x <= 14; x++) {
			mask[5 * 20 + x] = 1;
			mask[14 * 20 + x] = 1;
		}
		for (let y = 5; y <= 14; y++) {
			mask[y * 20 + 5] = 1;
			mask[y * 20 + 14] = 1;
		}
		const lines = joinPolylines(traceSkeleton(thin(mask, 20, 20), 20, 20));
		expect(lines).toHaveLength(1);
		expect(lines[0].length).toBeGreaterThan(30);
	});

	it("simplifies collinear points away", () => {
		expect(
			simplifyPolyline(
				[
					[0, 0],
					[1, 0.1],
					[2, 0],
					[3, 5],
				],
				0.5,
			),
		).toEqual([
			[0, 0],
			[2, 0],
			[3, 5],
		]);
	});
});

describe("processBoardFrame", () => {
	const board = blank(400, 200);
	line(board, [40, 40], [360, 40], 8, BLACK);
	line(board, [60, 100], [200, 170], 8, BLUE);
	const corners: Quad = [
		[90, 70],
		[560, 40],
		[580, 330],
		[70, 300],
	];

	it("traces the lines of a board seen at an angle", () => {
		const frame = cameraView(board, corners, 640, 400);
		const res = processBoardFrame(frame, corners, { aspect: 2, longSide: 400 });
		expect(res.width).toBe(400);
		expect(res.height).toBe(200);
		const colors = res.strokes.map((s) => s.color).sort();
		expect(colors).toEqual(["black", "blue"]);
		const black = res.strokes.find((s) => s.color === "black");
		for (const [, y] of black?.points ?? []) expect(Math.abs(y - 40)).toBeLessThan(4);
	});

	it("pulls corners on the frame's outer edge in to the writing surface", () => {
		const outer: Quad = [
			[80, 62],
			[572, 30],
			[592, 340],
			[60, 309],
		];
		const frame = cameraView(board, corners, 640, 400, 14);
		const refined = refineCorners(frame, outer, 2);
		for (let i = 0; i < 4; i++) {
			const before = Math.hypot(outer[i][0] - corners[i][0], outer[i][1] - corners[i][1]);
			const after = Math.hypot(refined[i][0] - corners[i][0], refined[i][1] - corners[i][1]);
			expect(after).toBeLessThan(before);
		}
	});

	it("sizes the board image by aspect", () => {
		expect(boardImageSize(2)).toEqual({ width: 1280, height: 640 });
		expect(boardImageSize(0.5, 100)).toEqual({ width: 50, height: 100 });
	});
});

describe("frame remnants", () => {
	it("drops a line left along the image edges by the board's frame", () => {
		const img = blank(200, 100);
		line(img, [1, 1], [1, 98], 2, BLACK);
		line(img, [1, 98], [60, 98], 2, BLACK);
		line(img, [40, 50], [160, 50], 5, BLACK);
		const { strokes } = vectorizeInk(extractInk(img.data, 200, 100));
		expect(strokes).toHaveLength(1);
		expect(strokes[0].points[0][1]).toBe(50);
	});
});

describe("glare", () => {
	it("still finds a washed-out line where the board is blown out", () => {
		const img = blank(200, 100, [255, 255, 255]);
		// A black line seen through glare: only ~16% darker than the board.
		line(img, [20, 50], [180, 50], 5, [214, 214, 214]);
		const { labels } = extractInk(img.data, 200, 100);
		expect(labels[50 * 200 + 100]).toBe(1);
		const { strokes } = vectorizeInk(extractInk(img.data, 200, 100));
		expect(strokes).toHaveLength(1);
	});

	it("does not take the same faint grey for ink on a normally lit board", () => {
		const img = blank(200, 100, [200, 200, 198]);
		line(img, [20, 50], [180, 50], 5, [170, 170, 168]);
		const { labels } = extractInk(img.data, 200, 100);
		expect(labels[50 * 200 + 100]).toBe(0);
	});
});

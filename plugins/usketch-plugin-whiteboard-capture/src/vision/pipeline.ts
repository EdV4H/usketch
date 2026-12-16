/**
 * カメラの 1 フレーム → 板の線。DOM を使わない純関数なので、テストからも Worker からも呼べる。
 */
import { insetQuad, type Quad, rectQuad, solveHomography, warpRgba } from "./homography.js";
import { type ExtractInkOptions, extractInk, measureFrameInsets } from "./ink.js";
import { type InkStroke, type VectorizeOptions, vectorizeInk } from "./vectorize.js";

/** An RGBA image (the shape of `ImageData`, without needing the DOM type). */
export interface RgbaImage {
	width: number;
	height: number;
	data: Uint8ClampedArray;
}

/** Size of the front-facing board image for a board of `aspect` (width / height). */
export function boardImageSize(aspect: number, longSide = 1280): { width: number; height: number } {
	if (!(aspect > 0)) return { width: longSide, height: longSide };
	return aspect >= 1
		? { width: longSide, height: Math.max(1, Math.round(longSide / aspect)) }
		: { width: Math.max(1, Math.round(longSide * aspect)), height: longSide };
}

/** Warp the board inside `corners` of `frame` to a front-facing `width × height` image. */
export function warpBoard(
	frame: RgbaImage,
	corners: Quad,
	width: number,
	height: number,
): RgbaImage {
	const outToSrc = solveHomography(rectQuad(width, height), corners);
	const data = warpRgba(frame.data, frame.width, frame.height, outToSrc, width, height);
	return { width, height, data };
}

/**
 * Pull corners that sit on the outer edge of the board's frame in to where the writing
 * surface starts. Returns `corners` unchanged when no frame band is found.
 */
export function refineCorners(frame: RgbaImage, corners: Quad, aspect: number): Quad {
	const { width, height } = boardImageSize(aspect, 640);
	const outToSrc = solveHomography(rectQuad(width, height), corners);
	const data = warpRgba(frame.data, frame.width, frame.height, outToSrc, width, height);
	const insets = measureFrameInsets(data, width, height);
	if (!insets.left && !insets.top && !insets.right && !insets.bottom) return corners;
	return insetQuad(outToSrc, width, height, insets);
}

export interface ProcessBoardOptions {
	/** Board width / height. */
	aspect: number;
	/**
	 * Long side of the board image the lines are traced in. Default: the board's size in
	 * the camera image (never enlarged: that would only blur), at most 1280.
	 */
	longSide?: number;
	ink?: ExtractInkOptions;
	vectorize?: VectorizeOptions;
}

export interface ProcessBoardResult {
	/** Size of the board image the stroke points are in. */
	width: number;
	height: number;
	strokes: InkStroke[];
	/** 1 where the board could not be seen. */
	unseen: Uint8Array;
}

/** The board's long side as seen in the camera (px), capped at 1280. */
export function naturalLongSide(corners: Quad, cap = 1280): number {
	const d = (a: number, b: number) =>
		Math.hypot(corners[a][0] - corners[b][0], corners[a][1] - corners[b][1]);
	const side = Math.max(d(0, 1), d(3, 2), d(0, 3), d(1, 2));
	return Math.max(16, Math.min(cap, Math.round(side)));
}

/** Camera frame + board corners → the lines on the board. */
export function processBoardFrame(
	frame: RgbaImage,
	corners: Quad,
	opts: ProcessBoardOptions,
): ProcessBoardResult {
	const { width, height } = boardImageSize(opts.aspect, opts.longSide ?? naturalLongSide(corners));
	const board = warpBoard(frame, corners, width, height);
	const ink = extractInk(board.data, width, height, opts.ink);
	const { strokes, unseen } = vectorizeInk(ink, opts.vectorize);
	return { width, height, strokes, unseen };
}

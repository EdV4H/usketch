/**
 * 板の四隅を見つける。書類スキャナー用の scanic（Rust→WASM、約 100KB）を使う。
 * 取り込みを始めたときに初めて読み込む（動的 import）。
 */
import type { Quad } from "./homography.js";

export interface DetectedCorners {
	corners: Quad;
	/** 0..1, how much the quad looks like a board. */
	confidence: number;
}

/** What scanic can read pixels from (a `<video>`, canvas, `ImageData`…). */
export type CornerSource = Parameters<typeof import("scanic").scanDocument>[0];

/** Below this, a found quad is treated as "not found". */
export const MIN_CORNER_CONFIDENCE = 0.5;

/**
 * Find the board in `source`. Returns null when nothing board-like is there. The corners
 * often sit on the outer edge of the board's frame; pass them through `refineCorners`.
 */
export async function detectBoardCorners(source: CornerSource): Promise<DetectedCorners | null> {
	const { scanDocument } = await import("scanic");
	const res = await scanDocument(source, {
		mode: "detect",
		maxProcessingDimension: 800,
		minDetectionConfidence: MIN_CORNER_CONFIDENCE,
	});
	if (!res.success || !res.corners) return null;
	const c = res.corners;
	return {
		corners: [
			[c.topLeft.x, c.topLeft.y],
			[c.topRight.x, c.topRight.y],
			[c.bottomRight.x, c.bottomRight.y],
			[c.bottomLeft.x, c.bottomLeft.y],
		],
		confidence: res.confidence ?? 0,
	};
}

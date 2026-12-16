/**
 * 「今の板を取り込む」本体。カメラの 1 フレームを線にして、取り込み枠の中の線と入れ替える。
 * HUD・サービス・ホストから同じものを呼ぶ。
 */
import type { BoardStore, Command, CommandRegistry, Point } from "@edv4h/usketch-shared";
import {
	createAddCaptureFrameCommand,
	createCaptureFrame,
	createReplaceCapturedCommand,
	findCaptureTarget,
	readTargetTag,
	selectedCaptureTarget,
	strokesToShapes,
} from "./capture-shapes.js";
import type { Quad } from "./vision/homography.js";
import type { ExtractInkOptions } from "./vision/ink.js";
import { processBoardFrame, type RgbaImage } from "./vision/pipeline.js";
import type { VectorizeOptions } from "./vision/vectorize.js";

export interface CaptureBoardInput {
	/** The camera image. */
	frame: RgbaImage;
	/** The board's corners in `frame` (TL, TR, BR, BL). */
	corners: Quad;
	/**
	 * Capture to write to. When its frame is gone (or none is given), the selected capture
	 * frame is used, else a new frame is made at `center`.
	 */
	captureId?: string;
	/** Board width / height for a new frame. */
	aspect: number;
	/** Where a new frame goes (world). */
	center: Point;
	/** Width of a new frame (world px). */
	frameWidth?: number;
	ink?: ExtractInkOptions;
	vectorize?: VectorizeOptions;
}

export interface CaptureBoardResult {
	captureId: string;
	frameId: string;
	/** Lines now on the board for this capture. */
	lines: number;
	/** Whether a new frame was made. */
	createdFrame: boolean;
}

/** Capture the board once, as one undo step. */
export function captureBoard(
	store: BoardStore,
	commands: CommandRegistry,
	input: CaptureBoardInput,
): CaptureBoardResult {
	let target =
		(input.captureId ? findCaptureTarget(store, input.captureId) : undefined) ??
		selectedCaptureTarget(store);
	const steps: Command[] = [];
	let createdFrame = false;
	if (!target) {
		target = createCaptureFrame({
			center: input.center,
			aspect: input.aspect,
			width: input.frameWidth,
			captureId: input.captureId,
		});
		steps.push(createAddCaptureFrameCommand(store, target));
		createdFrame = true;
	}
	const tag = readTargetTag(target);
	if (!tag) throw new Error("capture frame has no tag");
	const result = processBoardFrame(input.frame, input.corners, {
		aspect: tag.aspect,
		ink: input.ink,
		vectorize: input.vectorize,
	});
	const shapes = strokesToShapes(result, target, tag.captureId);
	// The replace command reads the current lines when built; build it after the frame
	// step so a new frame has none.
	commands.execute({
		execute: () => {
			for (const s of steps) s.execute();
			const replace = createReplaceCapturedCommand(store, tag.captureId, shapes);
			replace.execute();
			steps.push(replace);
		},
		undo: () => {
			for (let i = steps.length - 1; i >= 0; i--) steps[i].undo();
			// A redo builds the replace again from the board as it is then.
			if (steps.length > (createdFrame ? 1 : 0)) steps.pop();
		},
	});
	return { captureId: tag.captureId, frameId: target.id, lines: shapes.length, createdFrame };
}

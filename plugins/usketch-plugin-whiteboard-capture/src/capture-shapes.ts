/**
 * 取り込んだ線をボードの Shape にする純関数。`BoardStore` を受け取り、`Command` を返す
 * （HUD もホストもこれを呼ぶだけにする）。
 *
 * - 取り込み枠 = フレーム Shape。`x-whiteboard-capture-target` に取り込みの id と板の縦横比。
 * - 取り込んだ線 = フリーハンド Shape（ペン `felt`）。枠の子（`parentId`）で、
 *   `x-whiteboard-capture` に取り込みの id。次の取り込みはこの印の付いた線だけを入れ替える。
 */
import {
	type BoardStore,
	type Command,
	DEFAULT_STYLE,
	generateId,
	type Point,
	type ShapeData,
} from "@edv4h/usketch-shared";
import type { InkColor } from "./vision/ink.js";
import type { InkStroke } from "./vision/vectorize.js";

/** Key on a captured line: which capture made it. */
export const CAPTURED_KEY = "x-whiteboard-capture";
/** Key on the frame that captured lines go into. */
export const TARGET_KEY = "x-whiteboard-capture-target";

export interface CapturedTag {
	captureId: string;
}

export interface CaptureTargetTag {
	captureId: string;
	/** Board width / height. */
	aspect: number;
}

/** Marker colour → stroke colour (the freedraw palette's black / red / blue / green). */
export const INK_STROKE_COLORS: Record<InkColor, string> = {
	black: "#191C1C",
	red: "#DA3F00",
	blue: "#0050E4",
	green: "#00A573",
};

/** Default width (world px) of a new capture frame. */
export const DEFAULT_FRAME_WIDTH = 1200;

export function readTargetTag(shape: ShapeData | undefined): CaptureTargetTag | undefined {
	const tag = shape?.[TARGET_KEY] as Partial<CaptureTargetTag> | undefined;
	if (
		!tag ||
		typeof tag.captureId !== "string" ||
		!(typeof tag.aspect === "number" && tag.aspect > 0)
	)
		return undefined;
	return { captureId: tag.captureId, aspect: tag.aspect };
}

export function readCapturedTag(shape: ShapeData | undefined): CapturedTag | undefined {
	const tag = shape?.[CAPTURED_KEY] as Partial<CapturedTag> | undefined;
	return tag && typeof tag.captureId === "string" ? { captureId: tag.captureId } : undefined;
}

/** A new capture frame of `width × width / aspect`, centred on `center`. Not added. */
export function createCaptureFrame(opts: {
	center: Point;
	aspect: number;
	width?: number;
	captureId?: string;
	title?: string;
}): ShapeData {
	const width = opts.width ?? DEFAULT_FRAME_WIDTH;
	const height = Math.round(width / opts.aspect);
	const tag: CaptureTargetTag = { captureId: opts.captureId ?? generateId(), aspect: opts.aspect };
	return {
		id: generateId(),
		type: "frame",
		x: Math.round(opts.center.x - width / 2),
		y: Math.round(opts.center.y - height / 2),
		width,
		height,
		style: { ...DEFAULT_STYLE, fill: "#ffffff", stroke: "#9aa0a6", strokeWidth: 2, opacity: 1 },
		frameTitle: opts.title ?? "ホワイトボード",
		[TARGET_KEY]: tag,
	} as ShapeData;
}

/** The capture frame for `captureId`, if it is on the board. */
export function findCaptureTarget(store: BoardStore, captureId: string): ShapeData | undefined {
	for (const shape of store.getShapes().values()) {
		if (readTargetTag(shape)?.captureId === captureId) return shape;
	}
	return undefined;
}

/** The selected shape when it is exactly one capture frame. */
export function selectedCaptureTarget(store: BoardStore): ShapeData | undefined {
	const sel = store.getSelection();
	if (sel.size !== 1) return undefined;
	const shape = store.getShape([...sel][0]);
	return readTargetTag(shape) ? shape : undefined;
}

/** Ids of the lines a capture put on the board (and that nobody detached since). */
export function capturedLineIds(store: BoardStore, captureId: string): string[] {
	const ids: string[] = [];
	for (const shape of store.getShapes().values()) {
		if (readCapturedTag(shape)?.captureId === captureId) ids.push(shape.id);
	}
	return ids;
}

/**
 * Lines traced in a `width × height` board image → freedraw shapes inside `frame`
 * (stretched to the frame's current box). Not added.
 */
export function strokesToShapes(
	result: { width: number; height: number; strokes: readonly InkStroke[] },
	frame: ShapeData,
	captureId: string,
): ShapeData[] {
	const sx = frame.width / result.width;
	const sy = frame.height / result.height;
	const scale = (sx + sy) / 2;
	const tag: CapturedTag = { captureId };
	return result.strokes.map((stroke) => {
		const points = stroke.points.map(([x, y]) => ({ x: frame.x + x * sx, y: frame.y + y * sy }));
		const strokeWidth = Math.max(1, Math.round(stroke.width * scale * 10) / 10);
		const pad = strokeWidth / 2;
		let minX = Number.POSITIVE_INFINITY;
		let minY = Number.POSITIVE_INFINITY;
		let maxX = Number.NEGATIVE_INFINITY;
		let maxY = Number.NEGATIVE_INFINITY;
		for (const p of points) {
			if (p.x < minX) minX = p.x;
			if (p.y < minY) minY = p.y;
			if (p.x > maxX) maxX = p.x;
			if (p.y > maxY) maxY = p.y;
		}
		return {
			id: generateId(),
			type: "freedraw",
			x: minX - pad,
			y: minY - pad,
			width: maxX - minX + pad * 2,
			height: maxY - minY + pad * 2,
			style: { ...DEFAULT_STYLE, stroke: INK_STROKE_COLORS[stroke.color], strokeWidth, opacity: 1 },
			points,
			pen: "felt",
			parentId: frame.id,
			[CAPTURED_KEY]: tag,
		} as ShapeData;
	});
}

/**
 * Replace the lines of `captureId` on the board with `shapes`, as one undo step. Lines
 * someone detached (no tag any more) are left alone.
 */
export function createReplaceCapturedCommand(
	store: BoardStore,
	captureId: string,
	shapes: readonly ShapeData[],
): Command {
	const removed = capturedLineIds(store, captureId)
		.map((id) => store.getShape(id))
		.filter((s): s is ShapeData => !!s)
		.map((s) => ({ ...s }));
	const added = shapes.map((s) => ({ ...s }));
	return {
		execute: () => {
			for (const s of removed) store.deleteShape(s.id);
			for (const s of added) store.addShape({ ...s });
		},
		undo: () => {
			for (const s of added) store.deleteShape(s.id);
			for (const s of removed) store.addShape({ ...s });
		},
	};
}

/** Add a capture frame, as one undo step (selects it). */
export function createAddCaptureFrameCommand(store: BoardStore, frame: ShapeData): Command {
	return {
		execute: () => {
			store.addShape({ ...frame });
			store.setSelection([frame.id]);
		},
		undo: () => store.deleteShape(frame.id),
	};
}

import type { ShapeData } from "@edv4h/usketch-shared";
import { describe, expect, it } from "vitest";
import { captureBoard } from "../capture-board.js";
import {
	CAPTURED_KEY,
	capturedLineIds,
	createCaptureFrame,
	readCapturedTag,
	readTargetTag,
	strokesToShapes,
	TARGET_KEY,
} from "../capture-shapes.js";
import type { Quad } from "../vision/homography.js";
import { blank, cameraView, fakeCommands, fakeStore, line } from "./helpers.js";

const corners: Quad = [
	[60, 40],
	[580, 50],
	[570, 310],
	[70, 300],
];

function boardWith(lines: [[number, number], [number, number]][]) {
	const board = blank(400, 200);
	for (const [a, b] of lines) line(board, a, b, 8, [25, 25, 30]);
	return cameraView(board, corners, 640, 360);
}

describe("capture shapes", () => {
	it("makes a tagged frame of the board's shape", () => {
		const frame = createCaptureFrame({ center: { x: 0, y: 0 }, aspect: 2, width: 800 });
		expect(frame.type).toBe("frame");
		expect(frame.width).toBe(800);
		expect(frame.height).toBe(400);
		expect(frame.x).toBe(-400);
		expect(readTargetTag(frame)?.aspect).toBe(2);
	});

	it("maps board-image lines into the frame as tagged freedraw children", () => {
		const frame = { ...createCaptureFrame({ center: { x: 500, y: 250 }, aspect: 2, width: 1000 }) };
		const [shape] = strokesToShapes(
			{
				width: 100,
				height: 50,
				strokes: [
					{
						color: "red",
						width: 2,
						points: [
							[0, 0],
							[100, 50],
						],
					},
				],
			},
			frame,
			"cap1",
		);
		const points = (shape as ShapeData & { points: { x: number; y: number }[] }).points;
		expect(points[0]).toEqual({ x: 0, y: 0 });
		expect(points[1]).toEqual({ x: 1000, y: 500 });
		expect(shape.type).toBe("freedraw");
		expect(shape.parentId).toBe(frame.id);
		expect(shape.style.stroke).toBe("#DA3F00");
		expect(shape.style.strokeWidth).toBe(20);
		expect(readCapturedTag(shape)).toEqual({ captureId: "cap1" });
		expect(shape.x).toBe(-10);
		expect(shape.width).toBe(1020);
	});
});

describe("captureBoard", () => {
	it("makes a frame with the lines on the first capture, as one undo step", () => {
		const store = fakeStore();
		const commands = fakeCommands();
		const res = captureBoard(store, commands, {
			frame: boardWith([
				[
					[40, 50],
					[360, 50],
				],
			]),
			corners,
			aspect: 2,
			center: { x: 0, y: 0 },
			frameWidth: 800,
		});
		expect(res.createdFrame).toBe(true);
		expect(res.lines).toBe(1);
		const frame = store.getShape(res.frameId);
		expect(frame?.[TARGET_KEY]).toBeTruthy();
		expect(capturedLineIds(store, res.captureId)).toHaveLength(1);
		commands.undo();
		expect(store.shapes.size).toBe(0);
		commands.redo();
		expect(store.shapes.size).toBe(2);
	});

	it("replaces the previous capture's lines in the same frame", () => {
		const store = fakeStore();
		const commands = fakeCommands();
		const first = captureBoard(store, commands, {
			frame: boardWith([
				[
					[40, 50],
					[360, 50],
				],
			]),
			corners,
			aspect: 2,
			center: { x: 0, y: 0 },
		});
		const second = captureBoard(store, commands, {
			frame: boardWith([
				[
					[40, 50],
					[360, 50],
				],
				[
					[40, 150],
					[360, 150],
				],
			]),
			corners,
			captureId: first.captureId,
			aspect: 2,
			center: { x: 999, y: 999 },
		});
		expect(second.createdFrame).toBe(false);
		expect(second.frameId).toBe(first.frameId);
		expect(capturedLineIds(store, first.captureId)).toHaveLength(2);
		commands.undo();
		expect(capturedLineIds(store, first.captureId)).toHaveLength(1);
		commands.redo();
		expect(capturedLineIds(store, first.captureId)).toHaveLength(2);
	});

	it("leaves lines someone detached alone", () => {
		const store = fakeStore();
		const commands = fakeCommands();
		const first = captureBoard(store, commands, {
			frame: boardWith([
				[
					[40, 50],
					[360, 50],
				],
			]),
			corners,
			aspect: 2,
			center: { x: 0, y: 0 },
		});
		const [id] = capturedLineIds(store, first.captureId);
		store.updateShape(id, { [CAPTURED_KEY]: undefined } as Partial<ShapeData>);
		captureBoard(store, commands, {
			frame: boardWith([]),
			corners,
			captureId: first.captureId,
			aspect: 2,
			center: { x: 0, y: 0 },
		});
		expect(store.getShape(id)).toBeTruthy();
	});

	it("writes into a selected capture frame when no capture id is given", () => {
		const frame = createCaptureFrame({ center: { x: 0, y: 0 }, aspect: 2, captureId: "picked" });
		const store = fakeStore([frame]);
		store.setSelection([frame.id]);
		const res = captureBoard(store, fakeCommands(), {
			frame: boardWith([
				[
					[40, 50],
					[360, 50],
				],
			]),
			corners,
			aspect: 2,
			center: { x: 0, y: 0 },
		});
		expect(res.captureId).toBe("picked");
		expect(res.createdFrame).toBe(false);
	});
});

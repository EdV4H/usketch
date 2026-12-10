import { DEFAULT_STYLE } from "@edv4h/usketch-shared";
import { createBoardStore } from "@edv4h/usketch-store";
import { describe, expect, it } from "vitest";
import { getDrawDragPatch, isDrawnShapeKept } from "../draw-drag.js";
import { setLineArrowHead, setLineEnd, setLineStyle } from "../line-ops.js";
import {
	constrainLineAngle,
	flipLine,
	getLineEnds,
	getLineLocalEnds,
	hitTestLine,
	lineFromEnds,
	lineGpuPrimitive,
	moveLineEnd,
} from "../shapes/line.js";
import type { LineShapeData } from "../types.js";

function line(patch: Partial<LineShapeData> = {}): LineShapeData {
	return {
		id: "l1",
		type: "line",
		x: 0,
		y: 0,
		width: 100,
		height: 50,
		style: { ...DEFAULT_STYLE, strokeWidth: 2 },
		...patch,
	};
}

const close = (p: { x: number; y: number }, x: number, y: number) => {
	expect(p.x).toBeCloseTo(x);
	expect(p.y).toBeCloseTo(y);
};

describe("line ends", () => {
	it("a legacy line (no direction) runs top-left to bottom-right", () => {
		expect(getLineEnds(line())).toEqual({ start: { x: 0, y: 0 }, end: { x: 100, y: 50 } });
	});

	it("each direction picks its corners", () => {
		expect(getLineEnds(line({ lineDirection: "up-right" }))).toEqual({
			start: { x: 0, y: 50 },
			end: { x: 100, y: 0 },
		});
		expect(getLineEnds(line({ lineDirection: "down-left" }))).toEqual({
			start: { x: 100, y: 0 },
			end: { x: 0, y: 50 },
		});
		expect(getLineEnds(line({ lineDirection: "up-left" }))).toEqual({
			start: { x: 100, y: 50 },
			end: { x: 0, y: 0 },
		});
	});

	it("applies rotation around the box center (local ends stay unrotated)", () => {
		const l = line({ x: 0, y: 0, width: 100, height: 0, rotation: 90 });
		expect(getLineLocalEnds(l)).toEqual({ start: { x: 0, y: 0 }, end: { x: 100, y: 0 } });
		const { start, end } = getLineEnds(l);
		close(start, 50, -50);
		close(end, 50, 50);
	});

	it("lineFromEnds round-trips through getLineEnds in every direction", () => {
		for (const [s, e] of [
			[
				{ x: 10, y: 10 },
				{ x: 60, y: 30 },
			],
			[
				{ x: 60, y: 30 },
				{ x: 10, y: 10 },
			],
			[
				{ x: 10, y: 30 },
				{ x: 60, y: 10 },
			],
			[
				{ x: 60, y: 10 },
				{ x: 10, y: 30 },
			],
			[
				{ x: 10, y: 20 },
				{ x: 60, y: 20 },
			],
		]) {
			const shape = line(lineFromEnds(s, e));
			expect(getLineEnds(shape)).toEqual({ start: s, end: e });
		}
	});

	it("a horizontal line has a zero-height box", () => {
		expect(lineFromEnds({ x: 50, y: 20 }, { x: 10, y: 20 })).toEqual({
			x: 10,
			y: 20,
			width: 40,
			height: 0,
			lineDirection: "down-left",
		});
	});
});

describe("constrainLineAngle", () => {
	it("snaps to 15° steps and keeps the length", () => {
		close(constrainLineAngle({ x: 0, y: 0 }, { x: 100, y: 4 }), 100.08, 0);
		const p = constrainLineAngle({ x: 0, y: 0 }, { x: 100, y: 95 });
		close(p, Math.hypot(100, 95) / Math.SQRT2, Math.hypot(100, 95) / Math.SQRT2);
		close(constrainLineAngle({ x: 10, y: 10 }, { x: 12, y: -90 }), 10, 10 - Math.hypot(2, 100));
	});
});

describe("moveLineEnd", () => {
	it("moves one end and keeps the other", () => {
		const patch = moveLineEnd(line(), "end", { x: -20, y: 80 });
		const ends = getLineEnds(line(patch));
		expect(ends.start).toEqual({ x: 0, y: 0 });
		expect(ends.end).toEqual({ x: -20, y: 80 });
		expect(patch.lineDirection).toBe("down-left");
	});

	it("bakes a rotated line's angle into its ends", () => {
		const l = line({ width: 100, height: 0, rotation: 90 });
		const patch = moveLineEnd(l, "end", { x: 50, y: 100 });
		expect(patch.rotation).toBe(0);
		const ends = getLineEnds(line({ ...l, ...patch }));
		close(ends.start, 50, -50);
		close(ends.end, 50, 100);
	});

	it("constrains to 15° steps from the fixed end", () => {
		const patch = moveLineEnd(line(), "end", { x: 100, y: 3 }, { constrain: true });
		expect(patch.height).toBeCloseTo(0);
	});
});

describe("flipLine", () => {
	it("mirrors the direction on the flipped axes", () => {
		expect(flipLine(line(), { x: true, y: false })).toEqual({ lineDirection: "down-left" });
		expect(flipLine(line(), { x: false, y: true })).toEqual({ lineDirection: "up-right" });
		expect(flipLine(line({ lineDirection: "up-right" }), { x: true, y: true })).toEqual({
			lineDirection: "down-left",
		});
		expect(flipLine(line(), { x: false, y: false })).toEqual({});
	});
});

describe("hitTestLine", () => {
	it("hits near the line, not the empty box corner", () => {
		const l = line({ lineDirection: "up-right" }); // (0,50) → (100,0)
		expect(hitTestLine(l, { x: 50, y: 25 })).toBe(true);
		expect(hitTestLine(l, { x: 50, y: 29 })).toBe(true);
		expect(hitTestLine(l, { x: 5, y: 5 })).toBe(false);
	});

	it("hits a horizontal line", () => {
		expect(hitTestLine(line({ height: 0 }), { x: 50, y: 3 })).toBe(true);
		expect(hitTestLine(line({ height: 0 }), { x: 50, y: 8 })).toBe(false);
	});
});

describe("lineGpuPrimitive", () => {
	it("draws a plain line as a polyline and leaves arrows / dashes to the DOM", () => {
		const prim = lineGpuPrimitive(line({ lineDirection: "up-right" }));
		expect(prim?.kind).toBe("polyline");
		expect([...(prim?.vertices ?? [])]).toEqual([0, 50, 100, 0]);
		expect(lineGpuPrimitive(line({ height: 0 }))?.bounds.height).toBeGreaterThan(0);
		expect(lineGpuPrimitive(line({ arrowHead: "forward" }))).toBeNull();
		expect(lineGpuPrimitive(line({ lineStyle: "dashed" }))).toBeNull();
	});
});

describe("drawing a line", () => {
	it("runs from the press to the pointer in any direction", () => {
		const patch = getDrawDragPatch("line", { x: 100, y: 100 }, { x: 40, y: 20 });
		expect(getLineEnds(line(patch))).toEqual({
			start: { x: 100, y: 100 },
			end: { x: 40, y: 20 },
		});
	});

	it("keeps a horizontal line but not a click", () => {
		expect(isDrawnShapeKept("line", { width: 80, height: 0 })).toBe(true);
		expect(isDrawnShapeKept("line", { width: 1, height: 1 })).toBe(false);
		expect(isDrawnShapeKept("rectangle", { width: 80, height: 0 })).toBe(false);
	});
});

describe("line operations", () => {
	function storeWith(...shapes: LineShapeData[]) {
		const store = createBoardStore();
		for (const s of shapes) store.addShape(s);
		store.addShape({ ...line(), id: "r1", type: "rectangle" });
		return store;
	}

	it("sets the arrow head on lines only, as one undoable command", () => {
		const store = storeWith(line(), line({ id: "l2", arrowHead: "both" }));
		const command = setLineArrowHead(store, ["l1", "l2", "r1"], "forward");
		command?.execute();
		expect((store.getShape("l1") as LineShapeData).arrowHead).toBe("forward");
		expect((store.getShape("l2") as LineShapeData).arrowHead).toBe("forward");
		expect((store.getShape("r1") as LineShapeData).arrowHead).toBeUndefined();
		command?.undo();
		expect((store.getShape("l1") as LineShapeData).arrowHead).toBeUndefined();
		expect((store.getShape("l2") as LineShapeData).arrowHead).toBe("both");
	});

	it("returns null when nothing changes", () => {
		const store = storeWith(line({ lineStyle: "dashed" }));
		expect(setLineStyle(store, ["l1"], "dashed")).toBeNull();
		expect(setLineStyle(store, ["r1"], "dotted")).toBeNull();
	});

	it("moves an end undoably", () => {
		const store = storeWith(line());
		const command = setLineEnd(store, "l1", "start", { x: 150, y: 0 });
		command?.execute();
		expect(getLineEnds(store.getShape("l1") as LineShapeData)).toEqual({
			start: { x: 150, y: 0 },
			end: { x: 100, y: 50 },
		});
		command?.undo();
		expect(getLineEnds(store.getShape("l1") as LineShapeData)).toEqual({
			start: { x: 0, y: 0 },
			end: { x: 100, y: 50 },
		});
	});
});

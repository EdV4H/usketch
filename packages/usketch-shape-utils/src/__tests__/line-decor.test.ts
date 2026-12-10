import { describe, expect, it } from "vitest";
import { arrowHeadPoints, hasEndArrow, hasStartArrow } from "../line-decor.js";

describe("arrowHeadPoints", () => {
	it("points away from `from`, `size` long and 0.8 * size wide", () => {
		const pts = arrowHeadPoints({ x: 100, y: 0 }, { x: 0, y: 0 }, 10);
		expect(pts).not.toBeNull();
		const [tip, a, b] = pts as NonNullable<typeof pts>;
		expect(tip).toEqual({ x: 100, y: 0 });
		expect(a.x).toBeCloseTo(90);
		expect(b.x).toBeCloseTo(90);
		expect(Math.abs(a.y - b.y)).toBeCloseTo(8);
	});

	it("follows any direction", () => {
		const pts = arrowHeadPoints({ x: 0, y: 0 }, { x: 10, y: 10 }, 10) as NonNullable<
			ReturnType<typeof arrowHeadPoints>
		>;
		const back = { x: (pts[1].x + pts[2].x) / 2, y: (pts[1].y + pts[2].y) / 2 };
		expect(back.x).toBeCloseTo(10 / Math.SQRT2);
		expect(back.y).toBeCloseTo(10 / Math.SQRT2);
	});

	it("is null for a zero-length direction", () => {
		expect(arrowHeadPoints({ x: 5, y: 5 }, { x: 5, y: 5 }, 10)).toBeNull();
	});
});

describe("hasEndArrow / hasStartArrow", () => {
	it("reads the arrow head setting", () => {
		expect([hasStartArrow("none"), hasEndArrow("none")]).toEqual([false, false]);
		expect([hasStartArrow("forward"), hasEndArrow("forward")]).toEqual([false, true]);
		expect([hasStartArrow("backward"), hasEndArrow("backward")]).toEqual([true, false]);
		expect([hasStartArrow("both"), hasEndArrow("both")]).toEqual([true, true]);
		expect([hasStartArrow(undefined), hasEndArrow(undefined)]).toEqual([false, false]);
	});
});

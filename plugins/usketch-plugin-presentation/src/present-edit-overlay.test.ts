import type { ShapeData } from "@edv4h/usketch-shared";
import { createBoardStore } from "@edv4h/usketch-store";
import { describe, expect, it } from "vitest";
import { addThumbDirty, bumpThumbRevs, type ThumbDirty } from "./present-edit-overlay.js";

const box = (id: string, x: number, type = "rectangle"): ShapeData =>
	({ id, type, x, y: 0, width: 100, height: 100 }) as ShapeData;
const slides = [box("a", 0, "frame"), box("b", 1000, "frame")];

describe("slide thumbnail revisions", () => {
	it("bumps only the slides a changed shape was or is now over", () => {
		const store = createBoardStore();
		let dirty: ThumbDirty = [];
		store.onMutation((e) => {
			dirty = addThumbDirty(dirty, e, store);
		});
		store.addShape(box("s", 10));
		let revs = bumpThumbRevs(new Map(), slides, dirty);
		expect([...revs]).toEqual([["a", 1]]);

		dirty = [];
		store.updateShape("s", { x: 1010 }); // moved from a to b
		revs = bumpThumbRevs(revs, slides, dirty);
		expect([...revs]).toEqual([
			["a", 2],
			["b", 1],
		]);

		dirty = [];
		store.updateShape("s", { x: 5000 }); // left b for empty board
		store.updateShape("s", { x: 6000 });
		revs = bumpThumbRevs(revs, slides, dirty);
		expect(revs.get("a")).toBe(2);
		expect(revs.get("b")).toBe(2);
	});

	it("keeps the same map when nothing overlaps a slide (no re-render)", () => {
		const prev = new Map([["a", 3]]);
		expect(bumpThumbRevs(prev, slides, [box("x", 5000)])).toBe(prev);
	});

	it("bumps every slide on a removal (the gone shape's rect is unknown)", () => {
		const store = createBoardStore();
		store.addShape(box("s", 10));
		let dirty: ThumbDirty = [];
		store.onMutation((e) => {
			dirty = addThumbDirty(dirty, e, store);
		});
		store.deleteShape("s");
		expect(dirty).toBe("all");
		expect([...bumpThumbRevs(new Map(), slides, dirty)]).toEqual([
			["a", 1],
			["b", 1],
		]);
	});

	it("bumps only the slides under a permanently removed shape (its rect comes with the event)", () => {
		const store = createBoardStore();
		store.addShape(box("s", 1010));
		let dirty: ThumbDirty = [];
		store.onMutation((e) => {
			dirty = addThumbDirty(dirty, e, store);
		});
		store.removeShapePermanently?.("s");
		expect([...bumpThumbRevs(new Map(), slides, dirty)]).toEqual([["b", 1]]);
	});
});

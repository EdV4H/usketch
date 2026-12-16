import type { ShapeData } from "@edv4h/usketch-shared";
import { createBoardStore } from "@edv4h/usketch-store";
import { describe, expect, it } from "vitest";
import { bindGroupBounds } from "./group-bounds.js";

const rect = (id: string, x: number, y: number, parentId?: string): ShapeData =>
	({
		id,
		type: "rectangle",
		x,
		y,
		width: 10,
		height: 10,
		rotation: 0,
		style: {},
		parentId,
	}) as ShapeData;

function setup() {
	const store = createBoardStore();
	store.addShape({ ...rect("g", 0, 0), type: "group", width: 1, height: 1 });
	store.addShape(rect("a", 0, 0, "g"));
	store.addShape(rect("b", 20, 0, "g"));
	store.addShape(rect("other", 500, 500));
	bindGroupBounds(store);
	const box = () => {
		const g = store.getShape("g");
		return g && { x: g.x, y: g.y, width: g.width, height: g.height };
	};
	return { store, box };
}

describe("bindGroupBounds", () => {
	it("fits the group to its children when one moves", () => {
		const { store, box } = setup();
		store.updateShape("b", { x: 40, y: 5 });
		expect(box()).toEqual({ x: 0, y: 0, width: 50, height: 15 });
	});

	it("ends where the children are after a group drag (group first, then children)", () => {
		const { store, box } = setup();
		store.updateShape("a", { x: 0 }); // fit once: 0,0 30×10
		for (let f = 1; f <= 3; f++) {
			store.updateShape("g", { x: f * 7, y: f * 3 });
			store.updateShape("a", { x: f * 7, y: f * 3 });
			store.updateShape("b", { x: 20 + f * 7, y: f * 3 });
		}
		expect(box()).toEqual({ x: 21, y: 9, width: 30, height: 10 });
	});

	it("counts a child added after the bounds were first fitted", () => {
		const { store, box } = setup();
		store.updateShape("a", { x: 0 });
		store.addShape(rect("c", 0, 100, "g"));
		store.updateShape("c", { x: 0 });
		expect(box()).toEqual({ x: 0, y: 0, width: 30, height: 110 });
	});

	it("follows children moved in or out of the group and removed ones", () => {
		const { store, box } = setup();
		store.updateShape("a", { x: 0 });
		// "other" joins the group.
		store.updateShape("other", { parentId: "g" });
		expect(box()).toEqual({ x: 0, y: 0, width: 510, height: 510 });
		// It leaves again; a remaining child's move refits without it.
		store.updateShape("other", { parentId: undefined });
		store.updateShape("a", { x: 0, y: 0 });
		expect(box()).toEqual({ x: 0, y: 0, width: 30, height: 10 });
		// "b" is deleted; the next move of "a" fits "a" alone.
		store.deleteShape("b");
		store.updateShape("a", { x: 1 });
		expect(box()).toEqual({ x: 1, y: 0, width: 10, height: 10 });
	});
});

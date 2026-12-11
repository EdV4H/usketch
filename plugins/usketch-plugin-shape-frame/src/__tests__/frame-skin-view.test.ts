import { describe, expect, it } from "vitest";
import type { FrameSkin } from "../skin/frame-skin-types.js";
import { skinDrawsSame } from "../skin/frame-skin-view.js";
import type { FrameShapeData } from "../types.js";

const skin: FrameSkin = {
	id: "s",
	label: "S",
	thickness: 10,
	corner: { src: "corner.svg" },
	edge: { src: "edge.svg" },
};
const shape = {
	id: "f",
	type: "frame",
	x: 0,
	y: 0,
	width: 400,
	height: 300,
	rotation: 0,
	opacity: 1,
	zIndex: 0,
	updatedAt: 1,
	style: { fill: "transparent", stroke: "#333", strokeWidth: 2, opacity: 1 },
	frameSkin: { id: "s" },
} as unknown as FrameShapeData;

const same = (next: FrameShapeData, nextSkin = skin) =>
	skinDrawsSame({ skin, shape }, { skin: nextSkin, shape: next });

describe("skinDrawsSame", () => {
	it("a move (x / y / updatedAt, as a drag's spread makes it) draws the same", () => {
		expect(same(shape)).toBe(true);
		expect(same({ ...shape, x: 40, y: -12, updatedAt: 2 })).toBe(true);
	});

	it("a size, style, skin ref or other field change draws again", () => {
		expect(same({ ...shape, width: 401 })).toBe(false);
		expect(same({ ...shape, height: 299 })).toBe(false);
		expect(same({ ...shape, rotation: 90 })).toBe(false);
		expect(same({ ...shape, style: { ...shape.style } })).toBe(false);
		expect(same({ ...shape, frameSkin: { id: "s", scale: 2 } })).toBe(false);
		expect(same({ ...shape, frameTitle: "New" } as FrameShapeData)).toBe(false);
	});

	it("another skin object draws again, even with the same id", () => {
		expect(same(shape, { ...skin })).toBe(false);
	});

	it("a removed field draws again", () => {
		const { frameSkin: _, ...rest } = shape;
		expect(same(rest as FrameShapeData)).toBe(false);
	});
});

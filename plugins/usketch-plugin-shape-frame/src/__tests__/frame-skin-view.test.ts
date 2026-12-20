import type { ReactElement } from "react";
import { describe, expect, it } from "vitest";
import type { FrameEdgeFit, FrameSkin } from "../skin/frame-skin-types.js";
import { edgeClipsTiles, FrameSkinView, skinDrawsSame } from "../skin/frame-skin-view.js";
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

type Element = ReactElement<{ style?: { overflow?: string }; children?: unknown }>;

// The element tree FrameSkinView returns (its inner function, without rendering it).
const tree = (fit: FrameEdgeFit, next: FrameShapeData = shape): Element =>
	(
		FrameSkinView as unknown as {
			type: (props: { skin: FrameSkin; shape: FrameShapeData }) => Element;
		}
	).type({ skin: { ...skin, edgeFit: fit }, shape: next });

const children = (el: Element): Element[] =>
	([] as unknown[]).concat(el.props.children ?? []).flat() as Element[];

// The edges' boxes (the first group of children) and the props given to each tile's piece.
const edges = (fit: FrameEdgeFit) => (tree(fit).props.children as Element[][])[0] as Element[];
const pieceProps = (edge: Element) =>
	children(edge).map(
		(tile) => (children(tile)[0] as ReactElement<{ sideLength: number; sideOffset: number }>).props,
	);

describe("edge clipping", () => {
	it("only repeat cuts what the tiles draw past the edge's box", () => {
		expect(edgeClipsTiles("repeat")).toBe(true);
		expect(edgeClipsTiles("round")).toBe(false);
		expect(edgeClipsTiles("stretch")).toBe(false);
		expect(edgeClipsTiles(undefined)).toBe(false);
		expect(edges("repeat").map((e) => e.props.style?.overflow)).toEqual(Array(4).fill("hidden"));
		expect(edges("round").map((e) => e.props.style?.overflow)).toEqual(Array(4).fill(undefined));
	});
});

describe("a piece's place along its side", () => {
	it("an edge's tiles get the whole side and where they start on it", () => {
		// 400 × 300, thickness 10, inside: the top side is 400 long, its edge 380 between the
		// corners; the edge's box starts `bleed` (1) before the end of the first corner.
		const [top, right] = edges("stretch");
		expect(pieceProps(top as Element)).toEqual([
			expect.objectContaining({ sideLength: 400, sideOffset: 9 }),
		]);
		expect(pieceProps(right as Element)).toEqual([
			expect.objectContaining({ sideLength: 300, sideOffset: 9 }),
		]);
		// round: 38 tiles of 10, each starting `bleed` after its offset (the first at the box's start).
		const tiles = pieceProps(edges("round")[0] as Element);
		expect(tiles).toHaveLength(38);
		expect(tiles[0]).toEqual(expect.objectContaining({ sideLength: 400, sideOffset: 9 }));
		expect(tiles[1]?.sideOffset).toBeCloseTo(20);
		expect(tiles[37]?.sideOffset).toBeCloseTo(380);
	});
});

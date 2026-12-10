import { describe, expect, it } from "vitest";
import {
	frameSkinOutsideShare,
	layoutEdgeTiles,
	layoutFrameSkin,
	MAX_TILES_PER_EDGE,
} from "../skin/frame-skin-layout.js";
import type { FrameSkin, FrameSkinPlacement } from "../skin/frame-skin-types.js";

const corner = { src: "corner.svg" };
const edge = { src: "edge.svg" };
const skin: FrameSkin = { id: "s", label: "S", thickness: 10, corner, edge };

describe("layoutEdgeTiles", () => {
	it("stretch: one tile over the whole edge", () => {
		expect(layoutEdgeTiles(95, 10, "stretch")).toEqual([{ offset: 0, length: 95 }]);
	});

	it("round: whole tiles, resized so none is cut", () => {
		const tiles = layoutEdgeTiles(95, 10, "round");
		expect(tiles).toHaveLength(10);
		expect(tiles[0]).toEqual({ offset: 0, length: 9.5 });
		const last = tiles[tiles.length - 1];
		expect(last.offset + last.length).toBeCloseTo(95);
	});

	it("round: at least one tile on an edge shorter than a tile", () => {
		expect(layoutEdgeTiles(3, 10, "round")).toEqual([{ offset: 0, length: 3 }]);
	});

	it("repeat: tiles keep their length, centred, cut equally at both ends", () => {
		const tiles = layoutEdgeTiles(95, 10, "repeat");
		expect(tiles).toHaveLength(10);
		for (const tile of tiles) expect(tile.length).toBe(10);
		expect(tiles[0].offset).toBeCloseTo(-2.5);
		const last = tiles[tiles.length - 1];
		expect(last.offset + last.length).toBeCloseTo(97.5);
	});

	it("caps the tile count on a long edge", () => {
		expect(layoutEdgeTiles(100_000, 1, "round")).toHaveLength(MAX_TILES_PER_EDGE);
		expect(layoutEdgeTiles(100_000, 1, "repeat")).toHaveLength(MAX_TILES_PER_EDGE);
	});

	it("no tiles on an empty edge", () => {
		expect(layoutEdgeTiles(0, 10, "round")).toEqual([]);
	});
});

describe("layoutFrameSkin", () => {
	it("turns the top-left corner and the top edge into place", () => {
		const layout = layoutFrameSkin(skin, 200, 100);
		expect(layout.thickness).toBe(10);
		expect(layout.corners.map((c) => [c.position, c.box.rotation, c.box.cx, c.box.cy])).toEqual([
			["tl", 0, 5, 5],
			["tr", 90, 195, 5],
			["br", 180, 195, 95],
			["bl", 270, 5, 95],
		]);
		expect(
			layout.edges.map((e) => [e.position, e.box.rotation, e.box.width, e.box.height, e.along]),
		).toEqual([
			["top", 0, 180, 10, "x"],
			["right", 90, 80, 10, "x"],
			["bottom", 180, 180, 10, "x"],
			["left", 270, 80, 10, "x"],
		]);
		// The right edge's box, turned 90° about its centre, covers x 190…200, y 10…90.
		const right = layout.edges[1].box;
		expect([right.cx, right.cy]).toEqual([195, 50]);
		for (const c of layout.corners) expect(c.piece).toBe(corner);
		for (const e of layout.edges) expect(e.piece).toBe(edge);
	});

	it("draws overrides as they appear (not turned)", () => {
		const br = { src: "br.svg" };
		const left = { src: "left.svg" };
		const layout = layoutFrameSkin({ ...skin, corners: { br }, edges: { left } }, 200, 100);
		const brPlaced = layout.corners.find((c) => c.position === "br");
		expect(brPlaced?.piece).toBe(br);
		expect(brPlaced?.box.rotation).toBe(0);
		const leftPlaced = layout.edges.find((e) => e.position === "left");
		expect(leftPlaced?.piece).toBe(left);
		expect(leftPlaced?.box).toEqual({ cx: 5, cy: 50, width: 10, height: 80, rotation: 0 });
		expect(leftPlaced?.along).toBe("y");
	});

	it("scales thickness and tile length", () => {
		const layout = layoutFrameSkin({ ...skin, tileLength: 20, edgeFit: "repeat" }, 400, 200, 2);
		expect(layout.thickness).toBe(20);
		expect(layout.edges[0].tiles[0].length).toBe(40);
	});

	it("keeps the edges at most half the short side", () => {
		const layout = layoutFrameSkin({ ...skin, thickness: 80 }, 200, 100);
		expect(layout.thickness).toBe(50);
		// The vertical sides have no length left.
		expect(layout.edges.map((e) => e.position)).toEqual(["top", "bottom"]);
	});

	it("defaults to round tiles of the thickness", () => {
		const tiles = layoutFrameSkin(skin, 125, 100).edges[0].tiles;
		// 105 / 10 → 11 tiles (rounded), each 105 / 11.
		expect(tiles).toHaveLength(11);
		expect(tiles[0].length).toBeCloseTo(105 / 11);
	});

	it("draws nothing on an empty frame", () => {
		expect(layoutFrameSkin(skin, 0, 0)).toEqual({
			thickness: 0,
			outset: 0,
			corners: [],
			edges: [],
		});
	});

	it("inside by default: no outset", () => {
		expect(layoutFrameSkin(skin, 200, 100).outset).toBe(0);
	});

	it("center: the ring straddles the box's edge", () => {
		const layout = layoutFrameSkin({ ...skin, placement: "center" }, 200, 100);
		expect(layout.outset).toBe(5);
		// Corners are centred on the box's corners.
		expect(layout.corners.map((c) => [c.position, c.box.cx, c.box.cy])).toEqual([
			["tl", 0, 0],
			["tr", 200, 0],
			["br", 200, 100],
			["bl", 0, 100],
		]);
		// Edges are centred on the box's sides and run between the corners.
		expect(layout.edges.map((e) => [e.position, e.box.cx, e.box.cy, e.box.width])).toEqual([
			["top", 100, 0, 190],
			["right", 200, 50, 90],
			["bottom", 100, 100, 190],
			["left", 0, 50, 90],
		]);
	});

	it("outside: the ring goes around the box", () => {
		const layout = layoutFrameSkin({ ...skin, placement: "outside" }, 200, 100);
		expect(layout.outset).toBe(10);
		expect(layout.corners.map((c) => [c.position, c.box.cx, c.box.cy])).toEqual([
			["tl", -5, -5],
			["tr", 205, -5],
			["br", 205, 105],
			["bl", -5, 105],
		]);
		const top = layout.edges.find((e) => e.position === "top");
		expect(top?.box).toEqual({ cx: 100, cy: -5, width: 200, height: 10, rotation: 0 });
		const left = layout.edges.find((e) => e.position === "left");
		expect([left?.box.cx, left?.box.cy, left?.box.width]).toEqual([-5, 50, 100]);
	});

	it("center: the inner half of the edge takes at most half the short side", () => {
		const layout = layoutFrameSkin({ ...skin, placement: "center", thickness: 300 }, 200, 100);
		expect(layout.thickness).toBe(100);
		expect(layout.outset).toBe(50);
	});

	it("outside: keeps the full width on a small frame", () => {
		const layout = layoutFrameSkin({ ...skin, placement: "outside", thickness: 80 }, 40, 20);
		expect(layout.thickness).toBe(80);
		expect(layout.edges.map((e) => [e.position, e.tiles.length > 0])).toEqual([
			["top", true],
			["right", true],
			["bottom", true],
			["left", true],
		]);
	});

	it("a number: that share of the edge width lies outside the box", () => {
		const layout = layoutFrameSkin({ ...skin, placement: 0.25, thickness: 40 }, 200, 100);
		expect(layout.outset).toBe(10);
		expect(layout.corners.map((c) => [c.position, c.box.cx, c.box.cy])).toEqual([
			["tl", 10, 10],
			["tr", 190, 10],
			["br", 190, 90],
			["bl", 10, 90],
		]);
	});

	it("a number: the inner part of the edge takes at most half the short side", () => {
		const layout = layoutFrameSkin({ ...skin, placement: 0.75, thickness: 300 }, 200, 100);
		expect(layout.thickness).toBe(200);
		expect(layout.outset).toBe(150);
	});
});

describe("frameSkinOutsideShare", () => {
	it("named placements", () => {
		expect(frameSkinOutsideShare(undefined)).toBe(0);
		expect(frameSkinOutsideShare("inside")).toBe(0);
		expect(frameSkinOutsideShare("center")).toBe(0.5);
		expect(frameSkinOutsideShare("outside")).toBe(1);
	});

	it("numbers are clamped to 0…1, and NaN is inside", () => {
		expect(frameSkinOutsideShare(0.25)).toBe(0.25);
		expect(frameSkinOutsideShare(-1)).toBe(0);
		expect(frameSkinOutsideShare(2)).toBe(1);
		expect(frameSkinOutsideShare(Number.POSITIVE_INFINITY)).toBe(1);
		expect(frameSkinOutsideShare(Number.NEGATIVE_INFINITY)).toBe(0);
		expect(frameSkinOutsideShare(Number.NaN)).toBe(0);
	});

	it("an unknown name is inside, also one an object inherits", () => {
		const junk = (name: string) => frameSkinOutsideShare(name as FrameSkinPlacement);
		expect(junk("toString")).toBe(0);
		expect(junk("constructor")).toBe(0);
		expect(junk("sideways")).toBe(0);
	});
});

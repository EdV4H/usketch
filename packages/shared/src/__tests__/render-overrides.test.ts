import { describe, expect, it, vi } from "vitest";
import {
	applyRenderOverrides,
	createRenderOverrideRegistry,
	readShapeRenderFx,
	renderFxStyle,
} from "../render-overrides.js";
import type { ShapeData } from "../types/shape.js";

const shape = (id: string, extra: Partial<ShapeData> = {}): ShapeData => ({
	id,
	type: "rectangle",
	x: 0,
	y: 0,
	width: 10,
	height: 10,
	style: { fill: "#fff", stroke: "#000", strokeWidth: 1, opacity: 1 },
	...extra,
});

describe("applyRenderOverrides", () => {
	const list = [shape("a"), shape("b"), shape("c", { parentId: "b" }), shape("d")];

	it("returns the same list when nothing applies", () => {
		expect(applyRenderOverrides(list, new Map())).toBe(list);
		expect(applyRenderOverrides(list, new Map([["zz", { patch: { x: 1 } }]]))).toBe(list);
	});

	it("patches, attaches fx, drops hidden shapes and their descendants, keeps order", () => {
		const out = applyRenderOverrides(
			list,
			new Map([
				["a", { patch: { x: 5 }, opacity: 0.5, scale: 2 }],
				["b", { hidden: true }],
			]),
		);
		expect(out.map((s) => s.id)).toEqual(["a", "d"]);
		expect(out[0]?.x).toBe(5);
		expect(readShapeRenderFx(out[0] as ShapeData)).toEqual({ opacity: 0.5, scale: 2 });
		expect(out[1]).toBe(list[3]); // untouched shapes keep their object
		expect(list[0]?.x).toBe(0); // the input isn't changed
	});

	it("renderFxStyle only emits what changes the look", () => {
		expect(renderFxStyle(undefined)).toEqual({});
		expect(renderFxStyle({ opacity: 1, scale: 1 })).toEqual({});
		expect(renderFxStyle({ opacity: 0.25, scale: 1.5 })).toEqual({
			opacity: 0.25,
			scale: "scale(1.5)",
		});
	});
});

describe("RenderOverrideRegistry", () => {
	it("merges sources and notifies", () => {
		const reg = createRenderOverrideRegistry();
		const listener = vi.fn();
		reg.subscribe(listener);
		reg.set("one", new Map([["a", { patch: { x: 1 }, opacity: 0.5 }]]));
		reg.set("two", new Map([["a", { patch: { y: 2 }, opacity: 0.5, hidden: false }]]));
		expect(reg.get().get("a")).toEqual({ patch: { x: 1, y: 2 }, opacity: 0.25 });
		reg.set("one", null);
		reg.set("two", null);
		expect(reg.get().size).toBe(0);
		expect(listener).toHaveBeenCalledTimes(4);
		reg.set("two", null); // already empty: no notification
		expect(listener).toHaveBeenCalledTimes(4);
	});
});

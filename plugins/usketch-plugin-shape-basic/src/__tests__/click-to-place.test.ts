import {
	createActionRegistry,
	createCommandRegistry,
	createEventBus,
	createServiceRegistry,
	createShapeRegistry,
	createToolRegistry,
} from "@edv4h/usketch-core";
import type { CanvasPointerEvent, PluginContext, ToolContext } from "@edv4h/usketch-shared";
import { createBoardStore } from "@edv4h/usketch-store";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type BasicShapePluginOptions, createBasicShapePlugin } from "../plugin.js";
import { getLineEnds } from "../shapes/line.js";

function harness(opts?: BasicShapePluginOptions) {
	const store = createBoardStore();
	const ctx = {
		store,
		shapes: createShapeRegistry(),
		tools: createToolRegistry(),
		actions: createActionRegistry(),
		commands: createCommandRegistry(),
		events: createEventBus(),
		services: createServiceRegistry(),
		layers: { register: () => () => {} },
	} as unknown as PluginContext;
	createBasicShapePlugin(opts).setup(ctx);
	const tool = ctx.tools.get("basic-shape-draw");
	if (!tool) throw new Error("tool not registered");
	const toolCtx = ctx as unknown as ToolContext;
	// screen = world unless given (zoom 1).
	const at = (x: number, y: number, screen = { x, y }) =>
		({ worldPoint: { x, y }, screenPoint: screen }) as unknown as CanvasPointerEvent;
	const shapes = () => [...store.getShapes().values()];
	return { ctx, store, tool, toolCtx, at, shapes };
}

// The label editor listens on window; the tests only drive the draw tool.
beforeEach(() => {
	vi.stubGlobal("window", new EventTarget());
});
afterEach(() => {
	vi.unstubAllGlobals();
});

describe("basic-shape-draw clickToPlace", () => {
	it("creates nothing on a click by default", () => {
		const { tool, toolCtx, at, shapes } = harness();
		tool.onPointerDown?.(toolCtx, at(100, 100));
		tool.onPointerUp?.(toolCtx, at(100, 100));
		expect(shapes()).toEqual([]);
	});

	it("places the default-size subtype centered on the click point when enabled", () => {
		const { ctx, store, tool, toolCtx, at, shapes } = harness({ clickToPlace: true });
		ctx.events.emit("basic-shape:select-subtype", { type: "ellipse" });
		tool.onPointerDown?.(toolCtx, at(100, 100));
		tool.onPointerUp?.(toolCtx, at(101, 101));
		const [shape] = shapes();
		expect(shape).toMatchObject({ type: "ellipse" });
		expect(shape.x + shape.width / 2).toBe(100);
		expect(shape.y + shape.height / 2).toBe(100);
		expect(shape.width).toBeGreaterThan(2);
		expect([...store.getSelection()]).toEqual([shape.id]);
	});

	it("still creates nothing on a thin drag along one axis", () => {
		const { tool, toolCtx, at, shapes } = harness({ clickToPlace: true });
		tool.onPointerDown?.(toolCtx, at(100, 100));
		tool.onPointerMove?.(toolCtx, at(200, 101));
		tool.onPointerUp?.(toolCtx, at(200, 101));
		expect(shapes()).toEqual([]);
	});

	it("keeps the drag start as the corner when dragging", () => {
		const { tool, toolCtx, at, shapes } = harness({ clickToPlace: true });
		tool.onPointerDown?.(toolCtx, at(100, 100));
		tool.onPointerMove?.(toolCtx, at(160, 140));
		tool.onPointerUp?.(toolCtx, at(160, 140));
		expect(shapes()[0]).toMatchObject({ x: 100, y: 100, width: 60, height: 40 });
	});
	it("treats a tiny screen move as a click even when zoomed out", () => {
		const { tool, toolCtx, at, shapes } = harness({ clickToPlace: true });
		// zoom 0.25: 1 screen px = 4 world units, so the world box would be 8×8.
		tool.onPointerDown?.(toolCtx, at(100, 100, { x: 10, y: 10 }));
		tool.onPointerMove?.(toolCtx, at(108, 108, { x: 12, y: 12 }));
		tool.onPointerUp?.(toolCtx, at(108, 108, { x: 12, y: 12 }));
		const [shape] = shapes();
		expect(shape.width).toBeGreaterThan(8);
		expect(shape.x + shape.width / 2).toBe(100);
	});

	it("creates nothing when the draft is gone by pointer-up", () => {
		const { store, tool, toolCtx, at, shapes } = harness({ clickToPlace: true });
		tool.onPointerDown?.(toolCtx, at(100, 100));
		for (const id of store.getShapes().keys()) store.deleteShape(id);
		tool.onPointerUp?.(toolCtx, at(100, 100));
		expect(shapes()).toEqual([]);
	});
});

describe("basic-shape-draw lines", () => {
	const shift = (e: CanvasPointerEvent) => ({ ...e, shiftKey: true }) as CanvasPointerEvent;

	it("the Arrow entry draws a `line` with a forward head, end at the release point", () => {
		const { ctx, tool, toolCtx, at, shapes } = harness();
		ctx.events.emit("basic-shape:select-subtype", { type: "line-arrow" });
		tool.onPointerDown?.(toolCtx, at(100, 100));
		tool.onPointerMove?.(toolCtx, at(40, 160));
		tool.onPointerUp?.(toolCtx, at(40, 160));
		const [shape] = shapes();
		expect(shape).toMatchObject({ type: "line", arrowHead: "forward" });
		expect(getLineEnds(shape)).toEqual({ start: { x: 100, y: 100 }, end: { x: 40, y: 160 } });
	});

	it("keeps a horizontal line and Shift snaps it to 15° steps", () => {
		const { ctx, tool, toolCtx, at, shapes } = harness();
		ctx.events.emit("basic-shape:select-subtype", { type: "line" });
		tool.onPointerDown?.(toolCtx, at(100, 100));
		tool.onPointerMove?.(toolCtx, shift(at(200, 104)));
		tool.onPointerUp?.(toolCtx, shift(at(200, 104)));
		const [shape] = shapes();
		expect(shape).toMatchObject({ type: "line" });
		expect(shape.height).toBeCloseTo(0);
		expect(shape.width).toBeGreaterThan(99);
	});

	it("click-to-place puts a horizontal line centered on the click", () => {
		const { ctx, tool, toolCtx, at, shapes } = harness({ clickToPlace: true });
		ctx.events.emit("basic-shape:select-subtype", { type: "line-arrow" });
		tool.onPointerDown?.(toolCtx, at(100, 100));
		tool.onPointerUp?.(toolCtx, at(100, 100));
		const [shape] = shapes();
		expect(shape).toMatchObject({ type: "line", arrowHead: "forward", height: 0, y: 100 });
		expect(shape.x + shape.width / 2).toBe(100);
	});
});

import { createCommandRegistry } from "@edv4h/usketch-core";
import type { ShapeData } from "@edv4h/usketch-shared";
import { createBoardStore } from "@edv4h/usketch-store";
import { describe, expect, it, vi } from "vitest";
import { createDefaultFrame } from "../shapes/frame.js";
import { createFrameSkinRegistry } from "../skin/frame-skin-registry.js";
import {
	createFrameSkinApi,
	MAX_FRAME_SKIN_SCALE,
	setFrameSkin,
	setFrameSkinScale,
} from "../skin/frame-skin-service.js";
import type { FrameSkin } from "../skin/frame-skin-types.js";
import type { FrameShapeData } from "../types.js";

const skin: FrameSkin = {
	id: "wood",
	label: "木",
	thickness: 12,
	corner: { src: "c.svg" },
	edge: { src: "e.svg" },
};

function setup() {
	const store = createBoardStore();
	store.addShape(createDefaultFrame({ id: "f1", x: 0, y: 0 }));
	store.addShape(createDefaultFrame({ id: "f2", x: 400, y: 0 }));
	store.addShape({
		id: "r1",
		type: "rectangle",
		x: 0,
		y: 300,
		width: 10,
		height: 10,
		style: { fill: "#fff", stroke: "#000", strokeWidth: 1, opacity: 1 },
	} as ShapeData);
	const frame = (id: string) => store.getShape(id) as FrameShapeData;
	return { store, frame };
}

describe("setFrameSkin", () => {
	it("gives frames a skin, undoably, and skips other shapes", () => {
		const { store, frame } = setup();
		const cmd = setFrameSkin(store, ["f1", "r1"], "wood");
		cmd?.execute();
		expect(frame("f1").frameSkin).toEqual({ id: "wood" });
		expect(frame("f2").frameSkin).toBeUndefined();
		expect((store.getShape("r1") as FrameShapeData).frameSkin).toBeUndefined();
		cmd?.undo();
		expect(frame("f1").frameSkin).toBeUndefined();
	});

	it("keeps the scale when switching skins, and takes the skin off with null", () => {
		const { store, frame } = setup();
		store.updateShape("f1", { frameSkin: { id: "wood", scale: 2 } } as Partial<FrameShapeData>);
		setFrameSkin(store, ["f1"], "stone")?.execute();
		expect(frame("f1").frameSkin).toEqual({ id: "stone", scale: 2 });
		setFrameSkin(store, ["f1"], null)?.execute();
		expect(frame("f1").frameSkin).toBeUndefined();
	});

	it("returns null when nothing changes", () => {
		const { store } = setup();
		expect(setFrameSkin(store, ["f1"], null)).toBeNull();
		expect(setFrameSkin(store, ["r1"], "wood")).toBeNull();
	});
});

describe("setFrameSkinScale", () => {
	it("sets the scale of frames with a skin, clamped, 1 stored as none", () => {
		const { store, frame } = setup();
		setFrameSkin(store, ["f1"], "wood")?.execute();
		setFrameSkinScale(store, ["f1", "f2"], 99)?.execute();
		expect(frame("f1").frameSkin).toEqual({ id: "wood", scale: MAX_FRAME_SKIN_SCALE });
		expect(frame("f2").frameSkin).toBeUndefined();
		setFrameSkinScale(store, ["f1"], 1)?.execute();
		expect(frame("f1").frameSkin).toEqual({ id: "wood" });
	});

	it("ignores a non-finite scale", () => {
		const { store } = setup();
		setFrameSkin(store, ["f1"], "wood")?.execute();
		expect(setFrameSkinScale(store, ["f1"], Number.NaN)).toBeNull();
	});
});

describe("createFrameSkinApi", () => {
	it("registers skins and acts on the selection by default", () => {
		const { store, frame } = setup();
		const registry = createFrameSkinRegistry();
		const api = createFrameSkinApi(store, createCommandRegistry(), registry);
		const listener = vi.fn();
		api.subscribe(listener);
		const unregister = api.registerSkin(skin);
		expect(listener).toHaveBeenCalledTimes(1);
		expect(api.listSkins()).toEqual([skin]);
		expect(api.getSkin("wood")).toBe(skin);

		store.setSelection(["f2"]);
		api.setSkin("wood");
		api.setScale(1.5);
		expect(frame("f2").frameSkin).toEqual({ id: "wood", scale: 1.5 });
		expect(frame("f1").frameSkin).toBeUndefined();

		unregister();
		expect(api.listSkins()).toEqual([]);
	});

	it("unregistering a replaced skin keeps the replacement", () => {
		const registry = createFrameSkinRegistry();
		const unregisterOld = registry.register(skin);
		const replacement = { ...skin, label: "木 2" };
		registry.register(replacement);
		unregisterOld();
		expect(registry.get("wood")).toBe(replacement);
	});
});

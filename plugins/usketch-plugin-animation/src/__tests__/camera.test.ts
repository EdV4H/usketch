import { createCommandRegistry } from "@edv4h/usketch-core";
import { createRenderOverrideRegistry, type ShapeData } from "@edv4h/usketch-shared";
import { createBoardStore } from "@edv4h/usketch-store";
import { describe, expect, it } from "vitest";
import { createAnimationApi } from "../animation-service.js";
import { addCamera } from "../camera.js";
import { DeckTransport } from "../deck-player.js";
import { buildDeckTimeline } from "../deck-timeline.js";
import { pageModel } from "../page-model.js";
import { AnimationPlayer } from "../player.js";
import { PresetRegistry } from "../presets.js";
import { defaultIsSlide } from "../timeline.js";
import { frame, rect } from "./fixtures.js";

function setup() {
	const store = createBoardStore();
	const commands = createCommandRegistry();
	const overrides = createRenderOverrideRegistry();
	const player = new AnimationPlayer({ store, overrides, raf: () => 0, cancelRaf: () => {} });
	const transport = new DeckTransport({ store, player, fit: () => {}, raf: () => 0 });
	const api = createAnimationApi({
		store,
		commands,
		player,
		presets: new PresetRegistry(),
		isSlide: defaultIsSlide,
		transport,
	});
	const cam = (x: number) => {
		store.setViewport({ x: -x, y: 0, zoom: 1 });
		return addCamera(
			store,
			store.getViewport(),
			{ width: 1000, height: 600 },
			{
				isSlide: defaultIsSlide,
			},
		);
	};
	return { store, commands, overrides, api, cam };
}

describe("cameras", () => {
	it("make the page one timeline: each camera is a stop holding the clips after it", () => {
		const { store, commands, api, cam } = setup();
		// A frame is just a shape now.
		store.addShape(frame("f", 0, 0, 1000, 600));
		store.addShape(rect("a", 100, 100, { parentId: "f" }));
		store.addShape(rect("b", 2100, 100));
		const c1 = cam(0);
		commands.execute(c1.command);
		const c2 = cam(2000);
		commands.execute(c2.command);
		// a is framed by camera 1, b by camera 2: each goes to the end of its camera's scene.
		api.applyPreset(["b"], "fade-in");
		api.applyPreset(["a"], "fade-in");
		const model = pageModel(store.getShapes(), defaultIsSlide);
		expect(model.mode).toBe("camera");
		expect(model.scenes.map((s) => [s.id, s.clips.map((c) => c.shapeId)])).toEqual([
			[c1.id, ["a"]],
			[c2.id, ["b"]],
		]);
		expect(api.sceneOf("a")).toBe(c1.id);
		expect(api.timeline(c1.id)?.stepCount).toBe(1);

		// Moving b earlier passes camera 2: it now plays at camera 1.
		expect(api.moveOrder("b", -1)).toBe(true);
		expect(
			pageModel(store.getShapes(), defaultIsSlide).scenes[0]?.clips.map((c) => c.shapeId),
		).toEqual(["a", "b"]);
		// A camera itself moves too.
		expect(api.moveOrder(c2.id, -1)).toBe(true);
		expect(
			pageModel(store.getShapes(), defaultIsSlide).scenes[1]?.clips.map((c) => c.shapeId),
		).toEqual(["b"]);
	});

	it("lays the deck out by camera, the camera clip's length as the move", () => {
		const { store, commands, api, cam } = setup();
		store.addShape(rect("a", 100, 100));
		const c1 = cam(0);
		commands.execute(c1.command);
		api.applyPreset(["a"], "fade-in", { duration: 400 });
		api.setTiming([c1.id], { duration: 300 });
		const deck = buildDeckTimeline(store.getShapes(), []);
		expect(deck.slides.map((s) => [s.slideId, s.start, s.contentStart])).toEqual([[c1.id, 0, 300]]);
		expect(deck.clicks).toEqual([300]);
	});

	it("are hidden while playing", () => {
		const { commands, api, overrides, cam } = setup();
		const c1 = cam(0);
		commands.execute(c1.command);
		api.showStep(c1.id, 0, { animate: false });
		expect(overrides.get().get(c1.id)).toEqual({ hidden: true });
	});

	it("a new camera frames 80% of the screen at its aspect", () => {
		const { store, cam } = setup();
		const { id, command } = cam(0);
		command.execute();
		const c = store.getShape(id) as ShapeData;
		expect(c.width / c.height).toBeCloseTo(16 / 9);
		expect(c.height).toBeLessThanOrEqual(480 + 0.001);
	});
});

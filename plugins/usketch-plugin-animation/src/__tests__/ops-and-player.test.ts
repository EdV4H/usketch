import { createCommandRegistry } from "@edv4h/usketch-core";
import { createRenderOverrideRegistry } from "@edv4h/usketch-shared";
import { createBoardStore } from "@edv4h/usketch-store";
import { describe, expect, it } from "vitest";
import { createAnimationApi } from "../animation-service.js";
import { DeckTransport } from "../deck-player.js";
import { AnimationPlayer } from "../player.js";
import { PresetRegistry } from "../presets.js";
import { defaultIsSlide, PAGE_SCENE_ID } from "../timeline.js";
import { frame, rect } from "./fixtures.js";

function setup() {
	const store = createBoardStore();
	store.addShape(frame("s", 0, 0));
	store.addShape(rect("a", 10, 10, { parentId: "s" }));
	store.addShape(rect("b", 10, 100, { parentId: "s" }));
	const commands = createCommandRegistry();
	const overrides = createRenderOverrideRegistry();
	let now = 0;
	const frames: Array<() => void> = [];
	const player = new AnimationPlayer({
		store,
		overrides,
		now: () => now,
		raf: (cb) => frames.push(cb),
		cancelRaf: () => {},
		reducedMotion: () => false,
	});
	const presets = new PresetRegistry();
	const transport = new DeckTransport({
		store,
		player,
		now: () => now,
		raf: (cb) => frames.push(cb),
		cancelRaf: () => {},
		fit: () => {},
	});
	const api = createAnimationApi({
		store,
		commands,
		player,
		presets,
		isSlide: defaultIsSlide,
		transport,
	});
	const advance = (ms: number) => {
		now += ms;
		const pending = frames.splice(0);
		for (const f of pending) f();
	};
	return { store, commands, overrides, api, advance, player };
}

describe("editing", () => {
	it("adds clips at the end of the slide's order, replaces on re-apply, undoes", () => {
		const { api, commands } = setup();
		expect(api.applyPreset(["a"], "fade-in")).toBe(true);
		expect(api.applyPreset(["b"], "slide-in", { direction: "left" })).toBe(true);
		const tl = api.timeline("s");
		expect(tl?.clips.map((c) => c.shapeId)).toEqual(["a", "b"]);
		expect(tl?.stepCount).toBe(2);

		// Re-applying keeps the order and the clip id.
		const before = api.get("a")?.clips[0];
		api.applyPreset(["a"], "pop-in");
		const after = api.get("a")?.clips[0];
		expect(after?.id).toBe(before?.id);
		expect(after?.trigger.order).toBe(before?.trigger.order);
		expect(after?.preset).toBe("pop-in");

		commands.undo();
		expect(api.get("a")?.clips[0]?.preset).toBe("fade-in");
	});

	it("changes start / length / delay and the order", () => {
		const { api } = setup();
		api.applyPreset(["a"], "fade-in");
		api.applyPreset(["b"], "fade-in");
		api.setTiming(["b"], { start: "with", duration: 1000, delay: 200 });
		const b = api.get("b")?.clips[0];
		expect(b?.trigger.start).toBe("with");
		expect(b?.trigger.delay).toBe(200);
		expect(b?.duration).toBe(1000);
		expect(b?.tracks.opacity?.at(-1)?.t).toBe(1000);
		expect(api.timeline("s")?.stepCount).toBe(1);

		expect(api.moveOrder("b", -1)).toBe(true);
		expect(api.timeline("s")?.clips.map((c) => c.shapeId)).toEqual(["b", "a"]);
		expect(api.moveOrder("b", -1)).toBe(false);

		expect(api.clear(["a", "b"])).toBe(true);
		expect(api.timeline("s")?.clips).toEqual([]);
	});

	it("ignores non-finite lengths and delays", () => {
		const { api } = setup();
		api.applyPreset(["a"], "fade-in", { duration: Number.NaN });
		const a = api.get("a")?.clips[0];
		expect(a?.duration).toBe(500);
		api.setTiming(["a"], { duration: Number.NaN, delay: Number.POSITIVE_INFINITY });
		const after = api.get("a")?.clips[0];
		expect(after?.duration).toBe(500);
		expect(after?.trigger.delay).toBeUndefined();
		expect(after?.tracks.opacity?.every((k) => Number.isFinite(k.t))).toBe(true);
	});

	it("doesn't animate slides themselves", () => {
		const { api } = setup();
		expect(api.applyPreset(["s"], "fade-in")).toBe(false);
	});
});

describe("player", () => {
	it("hides entrances on step 0, plays a step frame by frame, then holds the end", () => {
		const { api, overrides, advance } = setup();
		api.applyPreset(["a"], "fade-in", { duration: 1000 });
		api.showStep("s", 0, { animate: false });
		expect(overrides.get().get("a")).toEqual({ hidden: true });

		api.showStep("s", 1, { animate: true });
		expect(api.getState()).toMatchObject({ step: 1, playing: true, stepCount: 1 });
		advance(500);
		const mid = overrides.get().get("a");
		expect(mid?.opacity).toBeGreaterThan(0);
		expect(mid?.opacity).toBeLessThan(1);
		advance(600);
		expect(api.getState()?.playing).toBe(false);
		expect(overrides.get().size).toBe(0);

		api.stop();
		expect(api.getState()).toBeNull();
		expect(overrides.get().size).toBe(0);
	});

	it("redraws a held step when the board changes", () => {
		const { api, overrides, store } = setup();
		api.applyPreset(["a", "b"], "fade-in");
		api.showStep("s", 1, { animate: false });
		expect(overrides.get().get("b")).toEqual({ hidden: true });
		store.updateShape("b", { "x-animation": undefined });
		expect(overrides.get().get("b")).toBeUndefined();
	});
});

describe("deck transport", () => {
	it("scrubs, plays to the next ▼ and stops there, then lets go on stop", () => {
		const { api, overrides, advance } = setup();
		api.applyPreset(["a"], "fade-in", { duration: 1000 });
		const deck = api.deck.timeline();
		expect(deck.clicks.length).toBe(1);
		const click = deck.clicks[0] as number;

		api.deck.seek(0);
		expect(api.deck.getState()).toMatchObject({ active: true, playing: false });
		expect(overrides.get().get("a")).toEqual({ hidden: true });

		api.deck.seek(click + 500);
		const mid = overrides.get().get("a");
		expect(mid?.opacity).toBeGreaterThan(0);
		expect(mid?.opacity).toBeLessThan(1);

		api.deck.seek(0);
		api.deck.play();
		advance(16);
		advance(click);
		expect(api.deck.getState()).toMatchObject({ waiting: true, playing: false, time: click });

		api.deck.play();
		advance(16);
		advance(5000);
		expect(api.deck.getState()).toMatchObject({ playing: false, time: deck.duration });
		expect(overrides.get().size).toBe(0);

		api.deck.stop();
		expect(api.deck.getState()).toMatchObject({ active: false, time: 0 });
		expect(api.getState()).toBeNull();
	});

	it("lets go when the presentation takes the player", () => {
		const { api } = setup();
		api.applyPreset(["a"], "fade-in");
		api.deck.seek(100);
		api.showStep("s", 1, { animate: false });
		expect(api.deck.getState().active).toBe(false);
	});
});

describe("shapes in no slide", () => {
	it("animate in the page's scene: ordered together, previewed and stepped", () => {
		const { api, store, overrides } = setup();
		store.addShape(rect("x", 5000, 5000));
		store.addShape(rect("y", 5200, 5000));
		api.applyPreset(["x"], "fade-in");
		api.applyPreset(["y"], "fade-in");
		const tl = api.timeline(PAGE_SCENE_ID);
		expect(tl?.clips.map((c) => c.shapeId)).toEqual(["x", "y"]);
		expect(tl?.stepCount).toBe(2);
		expect(api.moveOrder("y", -1)).toBe(true);
		expect(api.timeline(PAGE_SCENE_ID)?.clips.map((c) => c.shapeId)).toEqual(["y", "x"]);
		api.showStep(PAGE_SCENE_ID, 1, { animate: false });
		expect(overrides.get().get("x")).toEqual({ hidden: true });
		expect(overrides.get().has("y")).toBe(false);
	});
});

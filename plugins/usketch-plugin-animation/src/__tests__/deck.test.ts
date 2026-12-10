import { describe, expect, it } from "vitest";
import { buildDeckTimeline, clickBetween, deckPositionAt } from "../deck-timeline.js";
import { PAGE_SCENE_ID } from "../timeline.js";
import { fadeIn, frame, mapOf, rect, withClips } from "./fixtures.js";

const s1 = frame("s1", 0, 0);
const s2 = frame("s2", 1000, 0);
const a = withClips(rect("a", 10, 10, { parentId: "s1" }), [fadeIn("ca", "a1", "with", 400)]);
const b = withClips(rect("b", 10, 100, { parentId: "s1" }), [fadeIn("cb", "a2", "click", 500)]);
const c = withClips(rect("c", 1010, 10, { parentId: "s2" }), [
	fadeIn("cc", "a1", "click", 200, 100),
]);
const shapes = mapOf(s1, s2, a, b, c);
const deck = buildDeckTimeline(shapes, [s1, s2], { cameraMs: 600, minStepMs: 300 });

describe("deck timeline", () => {
	it("lays slides end to end: camera, step 0, each click step, then a beat", () => {
		const [d1, d2] = deck.slides;
		expect(d1?.start).toBe(0);
		expect(d1?.contentStart).toBe(600);
		// step 0: a (400ms, auto); step 1: b (500ms)
		expect(d1?.steps.map((s) => [s.start, s.end, s.waits])).toEqual([
			[600, 1000, false],
			[1000, 1500, true],
		]);
		expect(d1?.end).toBe(1800);
		expect(d2?.start).toBe(1800);
		// step 0 is empty (no room), step 1 = delay 100 + 200 = 300
		expect(d2?.steps.map((s) => [s.start, s.end])).toEqual([
			[2400, 2400],
			[2400, 2700],
		]);
		expect(deck.clicks).toEqual([1000, 1800, 2400]);
		expect(deck.duration).toBe(3000);
		const cc = d2?.clips[0];
		expect([cc?.at, cc?.until]).toEqual([2500, 2700]);
	});

	it("finds the slide, step and moment at a time", () => {
		expect(deckPositionAt(deck, 300)).toEqual({
			slideId: "s1",
			slideIndex: 0,
			step: 0,
			elapsed: 0,
		});
		expect(deckPositionAt(deck, 800)).toMatchObject({ slideId: "s1", step: 0, elapsed: 200 });
		expect(deckPositionAt(deck, 1250)).toMatchObject({ slideId: "s1", step: 1, elapsed: 250 });
		expect(deckPositionAt(deck, 2500)).toMatchObject({ slideId: "s2", step: 1, elapsed: 100 });
		expect(deckPositionAt(deck, 99999)).toMatchObject({ slideId: "s2", step: 1 });
		expect(deckPositionAt(buildDeckTimeline(shapes, []), 0)).toBeNull();
	});

	it("finds the next ▼ in a span", () => {
		expect(clickBetween(deck, 900, 1100)).toBe(1000);
		expect(clickBetween(deck, 1000, 1100)).toBeNull();
	});
});

describe("the page's own scene", () => {
	it("puts shapes in no slide first, without a camera move", () => {
		const loose = withClips(rect("x", 5000, 5000), [fadeIn("cx", "a1", "click", 400)]);
		const d = buildDeckTimeline(mapOf(s1, s2, a, b, c, loose), [s1, s2], {
			cameraMs: 600,
			minStepMs: 300,
		});
		const page = d.slides[0];
		expect(page?.slideId).toBe(PAGE_SCENE_ID);
		expect(page?.contentStart).toBe(0);
		expect(page?.clips.map((x) => x.shapeId)).toEqual(["x"]);
		expect(d.clicks[0]).toBe(0);
		expect(d.slides[1]?.slideId).toBe("s1");
		expect(deckPositionAt(d, 200)).toMatchObject({ slideId: PAGE_SCENE_ID, step: 1 });
	});

	it("has no page scene when every animated shape is in a slide", () => {
		expect(deck.slides.map((s) => s.slideId)).toEqual(["s1", "s2"]);
	});
});

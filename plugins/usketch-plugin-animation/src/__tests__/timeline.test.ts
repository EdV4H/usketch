import { describe, expect, it } from "vitest";
import { toRenderOverrides, valuesAt } from "../overrides.js";
import { cubicBezier, sampleTrack } from "../sample.js";
import { buildSlideTimeline, slideOf } from "../timeline.js";
import { readAnimation } from "../validate.js";
import { fadeIn, frame, mapOf, rect, withClips } from "./fixtures.js";

describe("sampling", () => {
	it("holds the first value before and the last after, and interpolates between", () => {
		const keys = [
			{ t: 100, v: 0, ease: "linear" as const },
			{ t: 300, v: 10 },
		];
		expect(sampleTrack(keys, 0)).toBe(0);
		expect(sampleTrack(keys, 200)).toBeCloseTo(5);
		expect(sampleTrack(keys, 999)).toBe(10);
	});

	it("cubic-bezier ease is 0 at 0, 1 at 1 and monotonic for ease-in-out", () => {
		const curve = [0.42, 0, 0.58, 1] as const;
		expect(cubicBezier(curve, 0)).toBe(0);
		expect(cubicBezier(curve, 1)).toBe(1);
		expect(cubicBezier(curve, 0.5)).toBeCloseTo(0.5, 2);
		expect(cubicBezier(curve, 0.25)).toBeLessThan(0.25);
	});
});

describe("slide timeline", () => {
	const slide = frame("s", 0, 0);
	const a = withClips(rect("a", 10, 10, { parentId: "s" }), [fadeIn("ca", "a1", "click", 500)]);
	const b = withClips(rect("b", 10, 100, { parentId: "s" }), [fadeIn("cb", "a2", "with", 300)]);
	const c = withClips(rect("c", 10, 200, { parentId: "s" }), [
		fadeIn("cc", "a3", "after", 200, 100),
	]);
	const d = withClips(rect("d", 10, 300, { parentId: "s" }), [fadeIn("cd", "a4", "click", 400)]);
	// Not parented, but its centre is inside the slide.
	const e = withClips(rect("e", 300, 300), [fadeIn("ce", "a0", "with", 250)]);
	// Outside every slide.
	const f = withClips(rect("f", 2000, 0), [fadeIn("cf", "a0", "click")]);
	const shapes = mapOf(slide, a, b, c, d, e, f);

	it("finds a shape's slide by parent, then by position", () => {
		expect(slideOf(shapes, a)?.id).toBe("s");
		expect(slideOf(shapes, e)?.id).toBe("s");
		expect(slideOf(shapes, f)).toBeNull();
		expect(slideOf(shapes, slide)).toBeNull();
	});

	it("schedules click / with / after into steps", () => {
		const tl = buildSlideTimeline(shapes, slide);
		expect(tl.clips.map((x) => [x.shapeId, x.step, x.start, x.end])).toEqual([
			["e", 0, 0, 250], // "with" before any click: plays when the slide is shown
			["a", 1, 0, 500],
			["b", 1, 0, 300], // with a
			["c", 1, 400, 600], // after b (ends 300) + 100 delay
			["d", 2, 0, 400],
		]);
		expect(tl.stepCount).toBe(2);
		expect(tl.stepDurations).toEqual([250, 600, 400]);
	});

	it("hides entrances until their step, then shows them", () => {
		const tl = buildSlideTimeline(shapes, slide);
		const at0 = toRenderOverrides(shapes, valuesAt(tl, { step: 0, elapsed: Infinity }));
		expect(at0.get("e")).toBeUndefined(); // played already
		expect(at0.get("a")).toEqual({ hidden: true });
		expect(at0.get("d")).toEqual({ hidden: true });
		const mid = toRenderOverrides(shapes, valuesAt(tl, { step: 1, elapsed: 250 }));
		expect(mid.get("a")?.opacity).toBeCloseTo(0.5);
		expect(mid.get("c")).toEqual({ hidden: true }); // starts at 400
		const end = toRenderOverrides(shapes, valuesAt(tl, { step: 2, elapsed: Infinity }));
		expect(end.size).toBe(0);
	});
});

describe("children follow an animated parent", () => {
	it("moves, rotates and fades descendants with the frame", () => {
		const group = withClips(rect("g", 0, 0, { width: 100, height: 100, type: "group" }), [
			{
				id: "spin",
				kind: "emphasis",
				trigger: { kind: "step", order: "a0", start: "click" },
				duration: 1000,
				tracks: {
					dx: [{ t: 0, v: 50 }],
					rotate: [{ t: 0, v: 90 }],
					opacity: [{ t: 0, v: 0.5 }],
				},
			},
		]);
		// Child centred at (75, 50): 25 right of the group's centre (50, 50).
		const child = rect("k", 65, 45, { width: 20, height: 10, parentId: "g" });
		const shapes = mapOf(group, child);
		const values = new Map([["g", { dx: 50, dy: 0, rotate: 90, scale: 1, opacity: 0.5 }]]);
		const o = toRenderOverrides(shapes, values);
		expect(o.get("g")?.patch).toEqual({ x: 50, rotation: 90 });
		const k = o.get("k");
		// Rotated 90° about (50, 50): (75, 50) → (50, 75), then +50 x → (100, 75).
		expect(k?.patch?.x).toBeCloseTo(100 - 10);
		expect(k?.patch?.y).toBeCloseTo(75 - 5);
		expect(k?.patch?.rotation).toBe(90);
		expect(k?.opacity).toBe(0.5);
	});
});

describe("validation", () => {
	it("drops malformed clips and keys, clamps and sorts", () => {
		const shape = {
			...rect("a", 0, 0),
			"x-animation": {
				v: 1,
				clips: [
					{ id: "", duration: 100, trigger: { kind: "step", order: "a0" } },
					{
						id: "ok",
						kind: "weird",
						duration: 1e9,
						trigger: { kind: "step", order: "a0", start: "nope", delay: -5 },
						tracks: {
							opacity: [
								{ t: 500, v: 1 },
								{ t: 0, v: 0 },
								{ t: "x", v: 1 },
							],
							bogus: [{ t: 0, v: 1 }],
						},
					},
					"junk",
				],
			},
		};
		const anim = readAnimation(shape);
		expect(anim?.clips).toHaveLength(1);
		const clip = anim?.clips[0];
		expect(clip?.kind).toBe("custom");
		expect(clip?.duration).toBe(60_000);
		expect(clip?.trigger).toEqual({ kind: "step", order: "a0", start: "click" });
		expect(clip?.tracks.opacity?.map((k) => k.t)).toEqual([0, 500]);
		expect(Object.keys(clip?.tracks ?? {})).toEqual(["opacity"]);
		expect(readAnimation(rect("b", 0, 0))).toBeNull();
	});
});

import { describe, expect, it } from "vitest";
import { diceHull, orientationShowing, readFace } from "../hull.js";
import { poseAt, simulateRoll } from "../simulate.js";
import { STANDARD_DICE } from "../spec.js";
import { isOnTrayFloor } from "../tray-shape.js";

/** A small seeded generator, so the tests roll the same way every time. */
function seeded(seed: number) {
	let s = seed >>> 0;
	return () => {
		s = (s * 1664525 + 1013904223) >>> 0;
		return s / 2 ** 32;
	};
}

const tray = { x: 0, y: 0, width: 356, height: 246 };

describe("simulateRoll", () => {
	it("rolls dice in a tray until they lie flat inside it", () => {
		for (let seed = 1; seed <= 6; seed++) {
			const random = seeded(seed);
			const dice = ["a", "b", "c"].map((id, i) => ({
				id,
				spec: i === 2 ? STANDARD_DICE.d20 : STANDARD_DICE.d6,
				cx: 120 + i * 50,
				cy: 110 + i * 10,
				lift: 60,
				orientation: orientationShowing(STANDARD_DICE.d6, 0, random() * 6),
				velocity: [(random() - 0.5) * 800, 40, (random() - 0.5) * 600] as const,
				spin: [random() * 30 - 15, random() * 10 - 5, random() * 30 - 15] as const,
			}));
			const result = simulateRoll({ dice, trays: [tray], random });
			expect(result.seconds).toBeGreaterThan(0.2);
			expect(result.seconds).toBeLessThanOrEqual(6);
			for (const d of dice) {
				const end = result.final[d.id];
				if (!end) throw new Error("no final pose");
				expect(isOnTrayFloor(tray, { x: end.cx, y: end.cy })).toBe(true);
				expect(readFace(d.spec, end.orientation).flat).toBeGreaterThan(0.9);
				// Resting on the felt: the height is above the floor, not the board.
				expect(end.h).toBeCloseTo(diceHull(d.spec).inradius, 0);
				const last = poseAt(result.track, d.id, result.track.frames - 1);
				expect(last?.cx).toBeCloseTo(end.cx, 0);
				expect(last?.cy).toBeCloseTo(end.cy, 0);
			}
		}
	});

	it("rolls on along the bare board the way it was thrown", () => {
		const result = simulateRoll({
			dice: [
				{
					id: "a",
					spec: STANDARD_DICE.d6,
					cx: 0,
					cy: 0,
					lift: 20,
					orientation: [0, 0, 0, 1],
					velocity: [1600, 110, 0],
					spin: [0, 0, -14],
				},
			],
			random: seeded(7),
		});
		const end = result.final.a;
		if (!end) throw new Error("no final pose");
		expect(end.cx).toBeGreaterThan(80);
		expect(Math.abs(end.cy)).toBeLessThan(end.cx);
		expect(readFace(STANDARD_DICE.d6, end.orientation).flat).toBeGreaterThan(0.9);
	});

	it("stops against a die at rest instead of passing through it", () => {
		const result = simulateRoll({
			dice: [
				{
					id: "a",
					spec: STANDARD_DICE.d6,
					cx: 0,
					cy: 0,
					orientation: [0, 0, 0, 1],
					velocity: [2400, 0, 0],
				},
			],
			obstacles: [{ spec: STANDARD_DICE.d6, cx: 70, cy: 0, orientation: [0, 0, 0, 1] }],
			random: seeded(3),
		});
		const end = result.final.a;
		if (!end) throw new Error("no final pose");
		expect(Math.hypot(end.cx - 70, end.cy)).toBeGreaterThan(40);
	});

	it("lays a die flat when time runs out before it stops", () => {
		const result = simulateRoll({
			dice: [
				{
					id: "a",
					spec: STANDARD_DICE.d20,
					cx: 0,
					cy: 0,
					lift: 400,
					orientation: [0.3, 0.2, 0.1, 0.9],
					spin: [20, 5, 20],
				},
			],
			random: seeded(1),
			maxSeconds: 0.1,
		});
		const end = result.final.a;
		if (!end) throw new Error("no final pose");
		expect(readFace(STANDARD_DICE.d20, end.orientation).flat).toBeCloseTo(1, 5);
		expect(end.h).toBeCloseTo(diceHull(STANDARD_DICE.d20).inradius, 1);
		const last = poseAt(result.track, "a", result.track.frames - 1);
		expect(last?.h).toBeCloseTo(end.h, 0);
	});
});

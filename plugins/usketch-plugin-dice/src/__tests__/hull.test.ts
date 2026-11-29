import { describe, expect, it } from "vitest";
import { diceHull, orientationShowing, readFace, symmetryTurn } from "../hull.js";
import { quatMultiply, rotate } from "../math.js";
import { STANDARD_DICE, STANDARD_DICE_KINDS } from "../spec.js";

const corners: Record<string, number> = {
	d4: 4,
	d6: 8,
	d8: 6,
	d10: 12,
	d12: 20,
	d20: 12,
	d100: 12,
};

describe("diceHull", () => {
	it.each(STANDARD_DICE_KINDS)("builds the %s solid from its faces", (kind) => {
		const spec = STANDARD_DICE[kind];
		const hull = diceHull(spec);
		expect(hull.vertices).toHaveLength(corners[kind] ?? 0);
		expect(hull.faces).toHaveLength(spec.faces.length);
		for (const face of hull.faces) expect(face.length).toBeGreaterThanOrEqual(3);
		expect(hull.radius).toBeGreaterThan(hull.inradius);
	});

	it.each(STANDARD_DICE_KINDS)("reads every face of a %s shown up", (kind) => {
		const spec = STANDARD_DICE[kind];
		spec.labels.forEach((label, i) => {
			const r = readFace(spec, orientationShowing(spec, i, 0.7));
			expect(r.label).toBe(label);
			expect(r.flat).toBeCloseTo(1, 5);
		});
	});

	it.each(["d6", "d8", "d10", "d12", "d20"] as const)(
		"puts opposite faces of a %s at the same total",
		(kind) => {
			const spec = STANDARD_DICE[kind];
			const hull = diceHull(spec);
			const sums = new Set<number>();
			hull.normals.forEach((n, i) => {
				const j = hull.normals.findIndex(
					(m) => m[0] + n[0] === 0 && m[1] + n[1] === 0 && m[2] + n[2] === 0,
				);
				const a = spec.labels[i];
				const b = spec.labels[j];
				if (a !== undefined && b !== undefined) sums.add(Number(a) + Number(b));
			});
			expect(sums.size).toBe(1);
		},
	);
});

describe("symmetryTurn", () => {
	it.each(STANDARD_DICE_KINDS)("turns a %s onto itself from any face to any other", (kind) => {
		const spec = STANDARD_DICE[kind];
		const hull = diceHull(spec);
		for (let from = 0; from < spec.faces.length; from++) {
			for (let to = 0; to < spec.faces.length; to++) {
				const turn = symmetryTurn(spec, from, to);
				expect(turn).not.toBeNull();
				if (!turn) continue;
				const n = rotate(turn, hull.normals[from] ?? [0, 0, 0]);
				const want = hull.normals[to] ?? [0, 0, 0];
				expect(n[0]).toBeCloseTo(want[0], 3);
				expect(n[1]).toBeCloseTo(want[1], 3);
				expect(n[2]).toBeCloseTo(want[2], 3);
			}
		}
	});

	it("shows the chosen face when the model is turned by it", () => {
		const spec = STANDARD_DICE.d20;
		const landed = orientationShowing(spec, 3, 1.1);
		const want = 11;
		const turn = symmetryTurn(spec, want, 3);
		if (!turn) throw new Error("no turn");
		expect(readFace(spec, quatMultiply(landed, turn)).index).toBe(want);
	});
});

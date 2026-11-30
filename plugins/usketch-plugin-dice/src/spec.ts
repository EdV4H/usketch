import type { Vec3 } from "./math.js";

/** One face of a die: its outward normal `[nx, ny, nz]` and its distance `d` from the center. */
export type DiceFacePlane = readonly [number, number, number, number];

/**
 * What a kind of die is: its solid (as face planes) and what is written on each
 * face. The solid is built from the planes (a convex polyhedron), so any fair
 * convex die works, not only the standard ones.
 *
 * The die's own frame has `y` pointing up; distances are in board pixels.
 */
export interface DiceSpec {
	/** The kind, stored on the dice shape (`d6`, `d20`, `fate`…). */
	kind: string;
	/** The face planes. Distances are board pixels: they set the die's size. */
	faces: readonly DiceFacePlane[];
	/** What is written on each face, in the order of `faces`. */
	labels: readonly string[];
	/**
	 * Which face counts: the one pointing up (default), or the one lying on the
	 * table (a d4 numbered at its corners reads from the face it stands on).
	 */
	read?: "up" | "down";
	/** What a face counts for in a total. Default: the label as a number (0 when it isn't one). */
	value?: (label: string) => number;
}

/** The standard kinds the plugin knows without being told. */
export type StandardDiceKind = "d4" | "d6" | "d8" | "d10" | "d12" | "d20" | "d100";
export const STANDARD_DICE_KINDS: readonly StandardDiceKind[] = [
	"d4",
	"d6",
	"d8",
	"d10",
	"d12",
	"d20",
	"d100",
];

const R = 0.57735;
const CUBE_CORNERS: Vec3[] = [
	[-R, -R, -R],
	[-R, -R, R],
	[-R, R, -R],
	[-R, R, R],
	[R, -R, -R],
	[R, -R, R],
	[R, R, -R],
	[R, R, R],
];
const D4: Vec3[] = [
	[-R, -R, -R],
	[-R, R, R],
	[R, -R, R],
	[R, R, -R],
];
const D6: Vec3[] = [
	[1, 0, 0],
	[-1, 0, 0],
	[0, 1, 0],
	[0, -1, 0],
	[0, 0, 1],
	[0, 0, -1],
];
const D10: Vec3[] = [
	[0.61295, 0.65266, 0.44533],
	[0.23413, -0.65266, 0.72056],
	[-0.23413, 0.65266, 0.72056],
	[-0.61295, -0.65266, 0.44533],
	[-0.75765, 0.65266, 0],
	[-0.61295, -0.65266, -0.44533],
	[-0.23413, 0.65266, -0.72056],
	[0.23413, -0.65266, -0.72056],
	[0.61295, 0.65266, -0.44533],
	[0.75765, -0.65266, 0],
];
const A = 0.52573;
const B = 0.85065;
const D12: Vec3[] = [
	[0, -A, -B],
	[-A, -B, 0],
	[-B, 0, -A],
	[0, -A, B],
	[-A, B, 0],
	[-B, 0, A],
	[0, A, -B],
	[A, -B, 0],
	[B, 0, -A],
	[0, A, B],
	[A, B, 0],
	[B, 0, A],
];
const C = 0.35682;
const E = 0.93417;
const D20: Vec3[] = [
	...CUBE_CORNERS,
	[-C, 0, -E],
	[0, -E, -C],
	[-E, -C, 0],
	[-C, 0, E],
	[0, -E, C],
	[-E, C, 0],
	[C, 0, -E],
	[0, E, -C],
	[E, -C, 0],
	[C, 0, E],
	[0, E, C],
	[E, C, 0],
];

const planes = (normals: readonly Vec3[], d: number): DiceFacePlane[] =>
	normals.map(([x, y, z]) => [x, y, z, d] as const);

/** A d10's `0` counts 10 and a d100's `00` counts 100, so the totals read like the dice say. */
const tenFor0 = (label: string) => (label === "0" ? 10 : Number(label) || 0);
const hundredFor00 = (label: string) => (label === "00" ? 100 : Number(label) || 0);

/**
 * The standard dice, sized like a game piece next to a sticky note (a d6 is
 * about 48 px across). Opposite faces add up to one more than the number of
 * faces (7 on a d6, 21 on a d20); a d4 reads from the face it stands on.
 */
export const STANDARD_DICE: Readonly<Record<StandardDiceKind, DiceSpec>> = {
	d4: { kind: "d4", faces: planes(D4, 12.4), labels: ["1", "2", "3", "4"], read: "down" },
	d6: { kind: "d6", faces: planes(D6, 23.8), labels: ["3", "4", "1", "6", "2", "5"] },
	d8: {
		kind: "d8",
		faces: planes(CUBE_CORNERS, 18.5),
		labels: ["8", "6", "4", "2", "7", "5", "3", "1"],
	},
	d10: {
		kind: "d10",
		faces: planes(D10, 21.7),
		labels: ["1", "0", "7", "4", "3", "8", "9", "2", "5", "6"],
		value: tenFor0,
	},
	d12: {
		kind: "d12",
		faces: planes(D12, 27.8),
		labels: ["11", "12", "9", "8", "3", "7", "5", "10", "6", "2", "1", "4"],
	},
	d20: {
		kind: "d20",
		faces: planes(D20, 27.8),
		labels: "19 14 9 5 16 12 7 2 15 20 17 8 18 10 13 3 11 6 1 4".split(" "),
	},
	d100: {
		kind: "d100",
		faces: planes(D10, 21.7),
		labels: ["10", "00", "70", "40", "30", "80", "90", "20", "50", "60"],
		value: hundredFor00,
	},
};

/** What `label` counts for on a die of `spec`. */
export function faceValue(spec: DiceSpec, label: string): number {
	if (spec.value) return spec.value(label);
	const n = Number(label);
	return Number.isFinite(n) ? n : 0;
}

/**
 * A spec registry: the standard dice, with the host's own on top (same `kind`
 * replaces the standard one, e.g. a model's own face table).
 */
export interface DiceSpecs {
	get(kind: string): DiceSpec | undefined;
	kinds(): readonly string[];
}

export function createDiceSpecs(custom: readonly DiceSpec[] = []): DiceSpecs {
	const byKind = new Map<string, DiceSpec>();
	for (const kind of STANDARD_DICE_KINDS) byKind.set(kind, STANDARD_DICE[kind]);
	for (const spec of custom) {
		if (spec.faces.length !== spec.labels.length) {
			throw new Error(
				`dice spec "${spec.kind}": ${spec.faces.length} faces but ${spec.labels.length} labels`,
			);
		}
		byKind.set(spec.kind, spec);
	}
	const kinds = [...byKind.keys()];
	return { get: (kind) => byKind.get(kind), kinds: () => kinds };
}

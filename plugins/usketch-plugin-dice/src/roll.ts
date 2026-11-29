import {
	type BoardStore,
	generateId,
	isReadOnly,
	type ShapeData,
	zIndexBetween,
} from "@edv4h/usketch-shared";
import { diceCenter, diceSize, isDice, readDiceMeta } from "./dice-shape.js";
import { readFace, symmetryTurn } from "./hull.js";
import { type Quat, quatMultiply, quatNormalize, round } from "./math.js";
import type { DicePlayback } from "./playback.js";
import type { DiceRoll, DiceRoller, DiceRollStore } from "./roll-store.js";
import {
	type DiceTrack,
	type SimDie,
	type SimObstacle,
	type SimTray,
	simulateRoll,
	UNIT,
} from "./simulate.js";
import { type DiceSpec, type DiceSpecs, faceValue } from "./spec.js";
import { isOnTrayFloor, isTray, trayFloor } from "./tray-shape.js";

/** One die of a roll about to be written, with the face physics landed on. */
export interface DiceDecideDie {
	id: string;
	kind: string;
	spec: DiceSpec;
	/** Index of the face the physics landed on. */
	landed: number;
}

/**
 * Picks the faces that come up, instead of the physics. Return a face index
 * per die (in the given order), `null` for a die to keep what it landed on, or
 * `null` to keep them all. A promise is awaited before anything is written
 * (e.g. a draw on the server). The die's model is turned onto itself so the
 * chosen face lands where the rolled one did: the tumble stays the same.
 */
export type DiceDecider = (
	dice: readonly DiceDecideDie[],
) => readonly (number | null)[] | null | Promise<readonly (number | null)[] | null>;

/** What the roll operations need besides the board: bound per store with {@link bindDice}. */
export interface DiceEnv {
	specs: DiceSpecs;
	rolls: DiceRollStore;
	playback: DicePlayback;
	/** In [0, 1). Default: `crypto.getRandomValues`. */
	random: () => number;
	/** The host's clock for `DiceRoll.at` (milliseconds). */
	now: () => number;
	roller: () => DiceRoller | null;
	decide?: DiceDecider;
}

const bound = new WeakMap<BoardStore, DiceEnv>();

/** Bind the roll operations of `store` to `env`. The plugin does this; returns the unbind function. */
export function bindDice(store: BoardStore, env: DiceEnv): () => void {
	bound.set(store, env);
	return () => {
		if (bound.get(store) === env) bound.delete(store);
	};
}

/** The env `store` is bound to, if any. */
export const diceEnvOf = (store: BoardStore): DiceEnv | undefined => bound.get(store);

/** A uniform random number in [0, 1) from the platform's secure generator. */
export function secureRandom(): number {
	const c = (globalThis as { crypto?: Crypto }).crypto;
	if (c?.getRandomValues) {
		const a = new Uint32Array(1);
		c.getRandomValues(a);
		return (a[0] ?? 0) / 2 ** 32;
	}
	return Math.random();
}

/** A uniformly random orientation. */
export function randomOrientation(random: () => number): Quat {
	const u1 = random();
	const u2 = random() * Math.PI * 2;
	const u3 = random() * Math.PI * 2;
	const a = Math.sqrt(1 - u1);
	const b = Math.sqrt(u1);
	return quatNormalize([a * Math.sin(u2), a * Math.cos(u2), b * Math.sin(u3), b * Math.cos(u3)]);
}

const sign = (random: () => number) => (random() < 0.5 ? -1 : 1);

/** Dice being rolled in this browser that aren't written yet (the physics or the decider runs). */
const pending = new Set<string>();

/** Whether the die `dieId` is rolling (playing, or about to be written). */
export function isDiceRolling(store: BoardStore, dieId: string): boolean {
	const env = bound.get(store);
	return !!env && (pending.has(dieId) || env.playback.active(dieId) !== null);
}

/** The dice a tray holds: its dice children, or dice lying on its floor. */
export function trayDice(store: BoardStore, trayId: string): ShapeData[] {
	const tray = store.getShape(trayId);
	if (!tray || !isTray(tray)) return [];
	const out: ShapeData[] = [];
	for (const [, s] of store.getShapes()) {
		if (!isDice(s)) continue;
		if (s.parentId === trayId || (!s.parentId && isOnTrayFloor(tray, diceCenter(s)))) out.push(s);
	}
	return out;
}

/** The tray whose floor `point` is on (the front one), or `undefined`. */
export function trayAt(store: BoardStore, point: { x: number; y: number }): ShapeData | undefined {
	const sorted = store.getShapesSorted();
	for (let i = sorted.length - 1; i >= 0; i--) {
		const s = sorted[i];
		if (s && isTray(s) && !s.hidden && isOnTrayFloor(s, point)) return s;
	}
	return undefined;
}

interface Planned {
	shape: ShapeData;
	spec: DiceSpec;
	sim: SimDie;
	/** Dropped in (a die just added), not rolled. */
	drop: boolean;
}

/** How a die is set going. */
export type DiceLaunch =
	/** Hop where it lies. */
	| { kind: "toss" }
	/** Thrown along the board at `velocity` (pixels per second). */
	| { kind: "throw"; velocity: { x: number; y: number } }
	/** Shaken and let go over the middle of its tray. */
	| { kind: "tray"; trayId: string; slot: number; of: number }
	/** Dropped from above (a die just added). */
	| { kind: "drop" };

/** Fastest throw, pixels per second: past this a flick only goes this fast. */
export const MAX_THROW_SPEED = 150 * UNIT;
/** How far around a roll other dice and trays are put in the roll world, pixels. */
const NEAR = 2400;

function launch(
	shape: ShapeData,
	spec: DiceSpec,
	how: Exclude<DiceLaunch, { kind: "tray" }>,
	random: () => number,
): SimDie {
	const meta = readDiceMeta(shape, spec);
	const c = diceCenter(shape);
	const base = { id: shape.id, spec, cx: c.x, cy: c.y, orientation: meta.orientation };
	const r = random;
	switch (how.kind) {
		case "toss":
			return {
				...base,
				lift: 1.5 * UNIT,
				velocity: [
					sign(r) * (4 + r() * 6) * UNIT,
					(38 + r() * 10) * UNIT,
					sign(r) * (4 + r() * 6) * UNIT,
				],
				spin: [sign(r) * (14 + r() * 10), r() * 8 - 4, sign(r) * (14 + r() * 10)],
			};
		case "throw": {
			const speed = Math.hypot(how.velocity.x, how.velocity.y);
			const k = speed > MAX_THROW_SPEED ? MAX_THROW_SPEED / speed : 1;
			const vx = (how.velocity.x * k) / UNIT;
			const vz = (how.velocity.y * k) / UNIT;
			return {
				...base,
				lift: 0.5 * UNIT,
				velocity: [vx * (0.9 + r() * 0.2) * UNIT, 10 * UNIT, vz * (0.9 + r() * 0.2) * UNIT],
				// Rolling the way it goes, give or take.
				spin: [vz * 0.35 + r() * 8 - 4, r() * 8 - 4, -vx * 0.35 + r() * 8 - 4],
			};
		}
		case "drop":
			return {
				...base,
				lift: 9 * UNIT,
				orientation: randomOrientation(r),
				spin: [r() * 10 - 5, 0, r() * 10 - 5],
			};
	}
}

function trayLaunch(
	shape: ShapeData,
	spec: DiceSpec,
	tray: ShapeData,
	slot: number,
	of: number,
	random: () => number,
): SimDie {
	const r = random;
	const floor = trayFloor(tray);
	const cx = floor.x + floor.width / 2;
	const cy = floor.y + floor.height / 2;
	// Spread round the middle, clear of the walls even in a small tray.
	const rx = Math.min(4 * UNIT, Math.max(0, floor.width / 2 - diceSize(spec) / 2));
	const ry = Math.min(3 * UNIT, Math.max(0, floor.height / 2 - diceSize(spec) / 2));
	const a = (slot / Math.max(1, of)) * Math.PI * 2 + r() * 0.8;
	const s = (28 + r() * 18) * UNIT;
	const dir = r() * Math.PI * 2;
	return {
		id: shape.id,
		spec,
		cx: cx + Math.cos(a) * rx,
		cy: cy + Math.sin(a) * ry,
		lift: (5.5 + slot * 0.6) * UNIT,
		orientation: randomOrientation(r),
		velocity: [Math.cos(dir) * s, 4 * UNIT, Math.sin(dir) * s],
		spin: [sign(r) * (16 + r() * 14), r() * 10 - 5, sign(r) * (16 + r() * 14)],
	};
}

/** A die let go over a tray's wall starts on the floor next to it instead of inside the wall. */
function offTheWalls(die: SimDie, trays: readonly SimTray[]): SimDie {
	for (const t of trays) {
		const inside =
			die.cx >= t.x && die.cx <= t.x + t.width && die.cy >= t.y && die.cy <= t.y + t.height;
		if (!inside || isOnTrayFloor(t, { x: die.cx, y: die.cy })) continue;
		const f = trayFloor(t);
		const m = Math.min(diceSize(die.spec) / 2, f.width / 2, f.height / 2);
		return {
			...die,
			cx: Math.min(f.x + f.width - m, Math.max(f.x + m, die.cx)),
			cy: Math.min(f.y + f.height - m, Math.max(f.y + m, die.cy)),
		};
	}
	return die;
}

/** Turn a recorded die by `turn` (in its own frame): same tumble, another face up. */
function turnTrack(track: DiceTrack, id: string, turn: Quat) {
	const poses = track.poses[id];
	if (!poses) return;
	for (let i = 0; i + 6 < poses.length; i += 7) {
		const q = quatMultiply(
			[poses[i + 3] ?? 0, poses[i + 4] ?? 0, poses[i + 5] ?? 0, poses[i + 6] ?? 1],
			turn,
		);
		poses[i + 3] = round(q[0], 4);
		poses[i + 4] = round(q[1], 4);
		poses[i + 5] = round(q[2], 4);
		poses[i + 6] = round(q[3], 4);
	}
}

/**
 * Roll dice: run the physics, then write where they stop and the recorded
 * track (outside undo), so everyone plays the same tumble. Each entry says how
 * its die is set going. Dice that are rolling already, or of an unknown kind,
 * are left out. Resolves to the roll, or `null` when nothing was rolled (no
 * dice, a read-only board, an unbound store).
 */
export async function rollDiceWith(
	store: BoardStore,
	entries: readonly { id: string; how: DiceLaunch }[],
): Promise<DiceRoll | null> {
	const env = bound.get(store);
	if (!env || isReadOnly(store)) return null;
	const planned: Planned[] = [];
	for (const { id, how } of entries) {
		const shape = store.getShape(id);
		if (!shape || !isDice(shape) || shape.locked || isDiceRolling(store, id)) continue;
		if (planned.some((p) => p.shape.id === id)) continue;
		const spec = env.specs.get(readDiceMeta(shape).kind);
		if (!spec) continue;
		if (how.kind === "tray") {
			const tray = store.getShape(how.trayId);
			if (!tray || !isTray(tray)) continue;
			planned.push({
				shape,
				spec,
				sim: trayLaunch(shape, spec, tray, how.slot, how.of, env.random),
				drop: false,
			});
		} else {
			planned.push({
				shape,
				spec,
				sim: launch(shape, spec, how, env.random),
				drop: how.kind === "drop",
			});
		}
	}
	if (planned.length === 0) return null;
	for (const p of planned) pending.add(p.shape.id);
	try {
		return await simulateAndWrite(store, env, planned);
	} finally {
		for (const p of planned) pending.delete(p.shape.id);
	}
}

async function simulateAndWrite(
	store: BoardStore,
	env: DiceEnv,
	planned: Planned[],
): Promise<DiceRoll | null> {
	const ids = new Set(planned.map((p) => p.shape.id));
	const xs = planned.map((p) => p.sim.cx);
	const ys = planned.map((p) => p.sim.cy);
	const box = {
		x0: Math.min(...xs) - NEAR,
		x1: Math.max(...xs) + NEAR,
		y0: Math.min(...ys) - NEAR,
		y1: Math.max(...ys) + NEAR,
	};
	const near = (x: number, y: number, w = 0, h = 0) =>
		x + w >= box.x0 && x <= box.x1 && y + h >= box.y0 && y <= box.y1;
	const obstacles: SimObstacle[] = [];
	const trays: SimTray[] = [];
	for (const [, s] of store.getShapes()) {
		if (s.hidden) continue;
		if (isTray(s) && near(s.x, s.y, s.width, s.height)) {
			trays.push({ x: s.x, y: s.y, width: s.width, height: s.height });
		} else if (isDice(s) && !ids.has(s.id)) {
			const c = diceCenter(s);
			const spec = env.specs.get(readDiceMeta(s).kind);
			if (!spec || !near(c.x, c.y)) continue;
			obstacles.push({
				spec,
				cx: c.x,
				cy: c.y,
				orientation: readDiceMeta(s, spec).orientation,
			});
		}
	}

	const result = simulateRoll({
		dice: planned.map((p) => offTheWalls(p.sim, trays)),
		obstacles,
		trays,
		random: env.random,
	});

	// What came up, and what the host's decider wants instead.
	const landed = planned.map((p) => {
		const end = result.final[p.shape.id];
		return end ? readFace(p.spec, end.orientation).index : 0;
	});
	const chosen = env.decide
		? await env.decide(
				planned.map((p, i) => ({
					id: p.shape.id,
					kind: p.spec.kind,
					spec: p.spec,
					landed: landed[i] ?? 0,
				})),
			)
		: null;
	planned.forEach((p, i) => {
		const want = chosen?.[i];
		const from = landed[i];
		const end = result.final[p.shape.id];
		if (want == null || from === undefined || want === from || !end) return;
		// Turn the model onto itself so `want` sits where `from` landed. A face
		// that can't be shown fails the roll: the board must never disagree with
		// the draw.
		const turn =
			Number.isInteger(want) && want >= 0 && want < p.spec.faces.length
				? symmetryTurn(p.spec, want, from)
				: null;
		if (!turn) {
			throw new Error(`dice: a ${p.spec.kind} can't be made to show face ${want}`);
		}
		turnTrack(result.track, p.shape.id, turn);
		end.orientation = quatNormalize(quatMultiply(end.orientation, turn));
	});

	// While the physics or the decider ran, a die may have gone, been moved or
	// been rolled by someone else: leave those as they are now.
	if (isReadOnly(store)) return null;
	const live = planned.filter((p) => {
		const now = store.getShape(p.shape.id);
		return (
			!!now &&
			now.x === p.shape.x &&
			now.y === p.shape.y &&
			readDiceMeta(now).rollId === readDiceMeta(p.shape).rollId
		);
	});
	if (live.length === 0) return null;

	const landing = live.flatMap((p) => {
		const end = result.final[p.shape.id];
		const shape = store.getShape(p.shape.id);
		if (!end || !shape) return [];
		const label = readFace(p.spec, end.orientation).label;
		return [{ p, end, shape, label, tray: trayAt(store, { x: end.cx, y: end.cy }) }];
	});
	const trayIds = new Set(landing.map((l) => l.tray?.id ?? null));
	const [onlyTray] = [...trayIds];
	const dice = landing.map(({ p, label }) => ({
		id: p.shape.id,
		kind: p.spec.kind,
		label,
		value: faceValue(p.spec, label),
	}));
	const roll: DiceRoll = {
		id: generateId(),
		at: env.now(),
		by: env.roller(),
		// The roll belongs to a tray when every die ended up in it. Dice only dropped in
		// (just added) aren't a roll of the tray: the tray keeps showing its last result.
		trayId: trayIds.size === 1 && onlyTray && !live.every((p) => p.drop) ? onlyTray : null,
		dice,
		total: dice.reduce((s, d) => s + d.value, 0),
		duration: Math.round(result.seconds * 1000),
		track: result.track,
	};

	// The roll goes first so others have the track by the time the dice move
	// (a die whose roll hasn't arrived yet keeps showing where it was). Then
	// where they stop goes on the shapes: if this browser closes now, the board
	// is still right.
	env.rolls.put(roll);
	let lastZ = store.getShapesSorted().at(-1)?.zIndex ?? null;
	for (const { p, end, shape, label, tray } of landing) {
		const wasInTray = isTray(shape.parentId ? store.getShape(shape.parentId) : undefined);
		const parentId = tray ? tray.id : wasInTray ? undefined : shape.parentId;
		const updates: Partial<ShapeData> = {
			x: round(end.cx - shape.width / 2, 2),
			y: round(end.cy - shape.height / 2, 2),
			parentId,
			meta: {
				...(shape.meta ?? {}),
				kind: p.spec.kind,
				orientation: end.orientation.map((n) => round(n, 5)),
				value: label,
				rollId: roll.id,
			} as ShapeData["meta"],
		};
		// Into a tray drawn over it: lift the die to the front so it isn't hidden.
		if (tray && (shape.zIndex ?? "") <= (tray.zIndex ?? "")) {
			lastZ = zIndexBetween(lastZ, null);
			updates.zIndex = lastZ;
		}
		store.updateShape(p.shape.id, updates);
	}
	return roll;
}

/** Toss dice where they lie. */
export const rollDice = (store: BoardStore, ids: readonly string[]) =>
	rollDiceWith(
		store,
		ids.map((id) => ({ id, how: { kind: "toss" } as const })),
	);

/** Throw dice along the board (a flick), `velocity` in pixels per second. */
export const throwDice = (
	store: BoardStore,
	ids: readonly string[],
	velocity: { x: number; y: number },
) =>
	rollDiceWith(
		store,
		ids.map((id) => ({ id, how: { kind: "throw", velocity } as const })),
	);

/** Shake every die in a tray and let them go over its middle. */
export function rollTray(store: BoardStore, trayId: string): Promise<DiceRoll | null> {
	const dice = trayDice(store, trayId).filter((d) => !isDiceRolling(store, d.id));
	return rollDiceWith(
		store,
		dice.map((d, slot) => ({ id: d.id, how: { kind: "tray", trayId, slot, of: dice.length } })),
	);
}

/**
 * Roll what is selected in one go: trays shake their dice, dice selected on
 * their own hop where they lie. One roll, so the total covers them all.
 */
export function rollSelection(store: BoardStore, ids: readonly string[]): Promise<DiceRoll | null> {
	const entries: { id: string; how: DiceLaunch }[] = [];
	const taken = new Set<string>();
	for (const id of ids) {
		const s = store.getShape(id);
		if (!s || !isTray(s)) continue;
		const dice = trayDice(store, id).filter((d) => !isDiceRolling(store, d.id));
		dice.forEach((d, slot) => {
			taken.add(d.id);
			entries.push({ id: d.id, how: { kind: "tray", trayId: id, slot, of: dice.length } });
		});
	}
	for (const id of ids) {
		if (!taken.has(id) && isDice(store.getShape(id))) entries.push({ id, how: { kind: "toss" } });
	}
	return rollDiceWith(store, entries);
}

/** Whether {@link rollSelection} would roll anything for `ids`. */
export function canRollSelection(store: BoardStore, ids: Iterable<string>): boolean {
	if (isReadOnly(store) || !bound.get(store)) return false;
	for (const id of ids) {
		const s = store.getShape(id);
		if (isDice(s) && !isDiceRolling(store, id)) return true;
		if (isTray(s) && trayDice(store, id).some((d) => !isDiceRolling(store, d.id))) return true;
	}
	return false;
}

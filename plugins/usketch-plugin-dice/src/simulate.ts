import {
	Body,
	Box,
	ContactMaterial,
	ConvexPolyhedron,
	Vec3 as CVec3,
	Material,
	Plane,
	World,
} from "cannon-es";
import { diceHull, readFace } from "./hull.js";
import {
	normalize,
	type Quat,
	quatFromUnitVectors,
	quatMultiply,
	quatNormalize,
	rotate,
	round,
	type Vec3,
} from "./math.js";
import type { DiceSpec } from "./spec.js";
import { TRAY_WALL } from "./tray-shape.js";

// The roll world: `x` right and `z` down the board (board pixels / UNIT), `y` up
// off the board. Tuned on the prototype at this scale (a d6 is ~4.3 units wide),
// so the board pixels are scaled down rather than re-tuning every constant.

/** Board pixels per unit of the roll world. */
export const UNIT = 11;
const GRAVITY = 900;
/** Thickness of a tray's felt floor (units). */
const FELT = 0.4;
/** The physical walls are taller than they look, so a hard roll can't jump out. */
const WALL_HALF_HEIGHT = 6;
const STEP = 1 / 120;
const STILL_SPEED = 0.5;
const STILL_SECONDS = 0.25;
/** A die resting with its face less square than this is leaning on something: nudge it. */
const FLAT_ENOUGH = 0.97;
const MAX_NUDGES = 4;

/** A die that is rolled. Board pixels, velocities in pixels per second. */
export interface SimDie {
	id: string;
	spec: DiceSpec;
	/** Center on the board. */
	cx: number;
	cy: number;
	/** Height of the bottom above where it would rest (pixels). Default 0. */
	lift?: number;
	orientation: Quat;
	/** `[right, up, down the board]`, pixels per second. */
	velocity?: Vec3;
	/** Angular velocity about `[x, y, z]` of the roll world, radians per second. */
	spin?: Vec3;
}

/** A die lying still nearby: the rolled ones bump into it, it doesn't move. */
export interface SimObstacle {
	spec: DiceSpec;
	cx: number;
	cy: number;
	orientation: Quat;
	/** Whether it lies on a tray's floor (it then sits on the felt). */
	onFloor?: boolean;
}

/** A tray, by its outer rectangle on the board. */
export interface SimTray {
	x: number;
	y: number;
	width: number;
	height: number;
}

export interface SimulateInput {
	dice: readonly SimDie[];
	obstacles?: readonly SimObstacle[];
	trays?: readonly SimTray[];
	/** In [0, 1). Used for the nudges that free a leaning die. */
	random: () => number;
	/** Stop after this long even if something still moves. Default 6. */
	maxSeconds?: number;
	/** Frames per second of the recorded track. Default 30. */
	fps?: number;
}

/** Where a die is: center on the board, height of the center above the board, and its turn. */
export interface DicePose {
	cx: number;
	cy: number;
	/** Height of the center above what it rests on (the board, or a tray's felt), pixels. */
	h: number;
	orientation: Quat;
}

/**
 * A recorded roll: for each die, `frames` poses of 7 numbers
 * (`cx, cy, h, qx, qy, qz, qw`), `fps` per second, the last being where it stopped.
 */
export interface DiceTrack {
	fps: number;
	frames: number;
	poses: Record<string, number[]>;
}

export interface SimulateResult {
	track: DiceTrack;
	final: Record<string, DicePose>;
	/** How long the roll takes to play, seconds. */
	seconds: number;
}

/** `orientation` turned the least so the face nearest up (or down, for a die read from below) lies flat. */
export function layFlat(spec: DiceSpec, orientation: Quat): Quat {
	const { index } = readFace(spec, orientation);
	const n = rotate(orientation, diceHull(spec).normals[index] ?? [0, 1, 0]);
	const want: Vec3 = spec.read === "down" ? [0, -1, 0] : [0, 1, 0];
	return quatNormalize(quatMultiply(quatFromUnitVectors(normalize(n), want), orientation));
}

/** The pose at frame `frame` of `id` in `track` (clamped to the recorded frames). */
export function poseAt(track: DiceTrack, id: string, frame: number): DicePose | null {
	const poses = track.poses[id];
	if (!poses || poses.length < 7) return null;
	const count = Math.floor(poses.length / 7);
	const i = Math.max(0, Math.min(count - 1, Math.floor(frame))) * 7;
	return {
		cx: poses[i] ?? 0,
		cy: poses[i + 1] ?? 0,
		h: poses[i + 2] ?? 0,
		orientation: quatNormalize([
			poses[i + 3] ?? 0,
			poses[i + 4] ?? 0,
			poses[i + 5] ?? 0,
			poses[i + 6] ?? 1,
		]),
	};
}

const floorOf = (t: SimTray) => ({
	x0: (t.x + TRAY_WALL) / UNIT,
	z0: (t.y + TRAY_WALL) / UNIT,
	x1: (t.x + t.width - TRAY_WALL) / UNIT,
	z1: (t.y + t.height - TRAY_WALL) / UNIT,
});

/**
 * Roll `dice` until they stop (offline, as fast as it computes) and record how
 * they moved. Whoever rolls runs this once; everyone plays the track back.
 */
export function simulateRoll(input: SimulateInput): SimulateResult {
	const fps = input.fps ?? 30;
	const maxSteps = Math.round((input.maxSeconds ?? 6) / STEP);
	const recordEvery = Math.max(1, Math.round(1 / fps / STEP));
	const { random } = input;

	const world = new World({ gravity: new CVec3(0, -GRAVITY, 0) });
	world.allowSleep = true;
	(world.solver as unknown as { iterations: number }).iterations = 14;
	const mDice = new Material("dice");
	const mBoard = new Material("board");
	const mFelt = new Material("felt");
	const mWall = new Material("wall");
	world.addContactMaterial(
		new ContactMaterial(mDice, mBoard, { friction: 0.12, restitution: 0.45 }),
	);
	world.addContactMaterial(
		new ContactMaterial(mDice, mFelt, { friction: 0.55, restitution: 0.18 }),
	);
	world.addContactMaterial(new ContactMaterial(mDice, mWall, { friction: 0.1, restitution: 0.5 }));
	world.addContactMaterial(new ContactMaterial(mDice, mDice, { friction: 0.2, restitution: 0.35 }));

	const ground = new Body({ mass: 0, shape: new Plane(), material: mBoard });
	ground.quaternion.setFromEuler(-Math.PI / 2, 0, 0);
	world.addBody(ground);

	const floors = (input.trays ?? []).map(floorOf);
	for (const f of floors) {
		const w = (f.x1 - f.x0) / 2;
		const d = (f.z1 - f.z0) / 2;
		if (w <= 0 || d <= 0) continue;
		const cx = (f.x0 + f.x1) / 2;
		const cz = (f.z0 + f.z1) / 2;
		const floor = new Body({ mass: 0, material: mFelt, shape: new Box(new CVec3(w, FELT / 2, d)) });
		floor.position.set(cx, FELT / 2, cz);
		world.addBody(floor);
		const t = TRAY_WALL / UNIT;
		const walls: [number, number, number, number][] = [
			[cx, f.z0 - t / 2, w + t, t / 2],
			[cx, f.z1 + t / 2, w + t, t / 2],
			[f.x0 - t / 2, cz, t / 2, d],
			[f.x1 + t / 2, cz, t / 2, d],
		];
		for (const [x, z, hw, hd] of walls) {
			const wall = new Body({
				mass: 0,
				material: mWall,
				shape: new Box(new CVec3(hw, WALL_HALF_HEIGHT, hd)),
			});
			wall.position.set(x, WALL_HALF_HEIGHT, z);
			world.addBody(wall);
		}
	}
	const floorAt = (x: number, z: number, pad = 0) =>
		floors.some((f) => x > f.x0 - pad && x < f.x1 + pad && z > f.z0 - pad && z < f.z1 + pad);

	const shapeOf = (spec: DiceSpec) => {
		const hull = diceHull(spec);
		return {
			hull,
			shape: new ConvexPolyhedron({
				vertices: hull.vertices.map(([x, y, z]) => new CVec3(x / UNIT, y / UNIT, z / UNIT)),
				faces: hull.faces,
			}),
		};
	};

	for (const o of input.obstacles ?? []) {
		const { hull, shape } = shapeOf(o.spec);
		const x = o.cx / UNIT;
		const z = o.cy / UNIT;
		const body = new Body({ mass: 0, material: mDice, shape });
		const onFloor = o.onFloor ?? floorAt(x, z);
		body.position.set(x, hull.inradius / UNIT + (onFloor ? FELT : 0), z);
		body.quaternion.set(...o.orientation);
		world.addBody(body);
	}

	interface Live {
		die: SimDie;
		body: Body;
		still: number;
		nudges: number;
		settled: boolean;
		poses: number[];
	}
	const live: Live[] = input.dice.map((die) => {
		const { hull, shape } = shapeOf(die.spec);
		const body = new Body({
			mass: 1,
			material: mDice,
			shape,
			allowSleep: true,
			sleepSpeedLimit: 0.6,
			sleepTimeLimit: 0.3,
		});
		const x = die.cx / UNIT;
		const z = die.cy / UNIT;
		const base = hull.inradius / UNIT + (floorAt(x, z) ? FELT : 0);
		body.position.set(x, base + (die.lift ?? 0) / UNIT, z);
		body.quaternion.set(...die.orientation);
		const [vx, vy, vz] = die.velocity ?? [0, 0, 0];
		body.velocity.set(vx / UNIT, vy / UNIT, vz / UNIT);
		const [wx, wy, wz] = die.spin ?? [0, 0, 0];
		body.angularVelocity.set(wx, wy, wz);
		world.addBody(body);
		return { die, body, still: 0, nudges: 0, settled: false, poses: [] };
	});

	/** Height of the floor under a point (the felt in a tray, else the board), units. */
	const groundAt = (x: number, z: number) => (floorAt(x, z) ? FELT : 0);
	const record = () => {
		for (const d of live) {
			const p = d.body.position;
			const q = d.body.quaternion;
			const n = Math.hypot(q.x, q.y, q.z, q.w) || 1;
			d.poses.push(
				round(p.x * UNIT, 1),
				round(p.z * UNIT, 1),
				round((p.y - groundAt(p.x, p.z)) * UNIT, 1),
				round(q.x / n, 4),
				round(q.y / n, 4),
				round(q.z / n, 4),
				round(q.w / n, 4),
			);
		}
	};

	record();
	let steps = 0;
	while (steps < maxSteps && !live.every((d) => d.settled)) {
		for (const d of live) {
			const p = d.body.position;
			// Over the felt the air is thick, so a die in the tray calms down soon.
			const inside = floorAt(p.x, p.z, 1) && p.y < WALL_HALF_HEIGHT * 2;
			d.body.linearDamping = inside ? 0.32 : 0.04;
			d.body.angularDamping = inside ? 0.32 : 0.06;
		}
		world.step(STEP);
		steps++;
		for (const d of live) {
			if (d.settled) continue;
			const v = d.body.velocity.length();
			const w = d.body.angularVelocity.length();
			const still = d.body.sleepState === Body.SLEEPING || (v < STILL_SPEED && w < STILL_SPEED);
			d.still = still ? d.still + STEP : 0;
			if (d.still < STILL_SECONDS) continue;
			const q = d.body.quaternion;
			const { flat } = readFace(d.die.spec, [q.x, q.y, q.z, q.w]);
			if (flat < FLAT_ENOUGH && d.nudges < MAX_NUDGES) {
				// Stopped leaning on a wall or another die: shake it a little.
				d.nudges++;
				d.still = 0;
				d.body.wakeUp();
				d.body.velocity.set(random() * 6 - 3, 18, random() * 6 - 3);
				d.body.angularVelocity.set(random() * 10 - 5, 0, random() * 10 - 5);
			} else {
				d.settled = true;
				// Hold it where it is: dice still rolling bounce off it and can't push it on.
				d.body.mass = 0;
				d.body.type = Body.STATIC;
				d.body.velocity.setZero();
				d.body.angularVelocity.setZero();
				d.body.updateMassProperties();
			}
		}
		if (steps % recordEvery === 0) record();
	}
	if (steps % recordEvery !== 0) record();

	// Out of time while still moving, or stuck leaning after the nudges: lay it
	// flat on the face nearest up, resting on what is under it, so the result is clear.
	let snapped = false;
	for (const d of live) {
		const q = d.body.quaternion;
		const turned: Quat = [q.x, q.y, q.z, q.w];
		if (d.settled && readFace(d.die.spec, turned).flat >= FLAT_ENOUGH) continue;
		const flat = layFlat(d.die.spec, turned);
		const p = d.body.position;
		d.body.quaternion.set(...flat);
		p.y = groundAt(p.x, p.z) + diceHull(d.die.spec).inradius / UNIT;
		snapped = true;
	}
	if (snapped) record();

	const frames = Math.floor((live[0]?.poses.length ?? 0) / 7);
	const poses: Record<string, number[]> = {};
	const final: Record<string, DicePose> = {};
	for (const d of live) {
		poses[d.die.id] = d.poses;
		const q = d.body.quaternion;
		final[d.die.id] = {
			cx: d.body.position.x * UNIT,
			cy: d.body.position.z * UNIT,
			h: (d.body.position.y - groundAt(d.body.position.x, d.body.position.z)) * UNIT,
			orientation: quatNormalize([q.x, q.y, q.z, q.w]),
		};
	}
	return { track: { fps, frames, poses }, final, seconds: Math.max(0, frames - 1) / fps };
}

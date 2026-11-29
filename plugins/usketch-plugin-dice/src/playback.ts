import { quatSlerp } from "./math.js";
import type { DiceRoll, DiceRollStore } from "./roll-store.js";
import { type DicePose, poseAt } from "./simulate.js";

/** A die's roll being played: the roll and where in it we are. */
export interface ActivePlay {
	roll: DiceRoll;
	/** Fractional frame of `roll.track`. */
	frame: number;
}

/**
 * Plays rolls back in this browser. A roll starts playing when this browser
 * first sees it (so everyone sees the whole tumble, even a little late); rolls
 * already there when the board opened, or that arrive long after they were
 * made, are not played.
 */
export interface DicePlayback {
	/** The roll `dieId` is playing at `now`, or `null` when it lies still. */
	active(dieId: string, now?: number): ActivePlay | null;
	/** Whether this browser has `rollId` (a die can name a roll that hasn't arrived yet). */
	has(rollId: string): boolean;
	/** Whether any die of `roll` is still playing. */
	isPlaying(rollId: string, now?: number): boolean;
	/** The newest roll that moved `dieId`, played or not. */
	latestOf(dieId: string): DiceRoll | undefined;
	/** Told when a roll starts, and when one ends (after its last frame). */
	subscribe(listener: () => void): () => void;
	/** Told once per roll this browser played, when it ends. */
	onSettled(listener: (roll: DiceRoll) => void): () => void;
	dispose(): void;
}

export interface PlaybackOptions {
	/**
	 * The clock rolls are stamped with (`DiceRoll.at`). A roll that should have
	 * ended a while ago by it (one that arrives late, e.g. with the first sync
	 * after opening the board) shows its result without playing. Default `Date.now`.
	 */
	clock?: () => number;
	/** The local clock playback runs on. Default `performance.now`. */
	now?: () => number;
	setTimer?: (fn: () => void, ms: number) => unknown;
	clearTimer?: (handle: unknown) => void;
}

const defaultNow = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

/** How late a roll may arrive and still be played, beyond its own length (clocks differ a little). */
const LATE_GRACE = 5000;

export function createPlayback(rolls: DiceRollStore, opts: PlaybackOptions = {}): DicePlayback {
	const now = opts.now ?? defaultNow;
	const clock = opts.clock ?? Date.now;
	const setTimer = opts.setTimer ?? ((fn, ms) => setTimeout(fn, ms));
	const clearTimer = opts.clearTimer ?? ((h) => clearTimeout(h as ReturnType<typeof setTimeout>));
	const startedAt = new Map<string, number>();
	const seen = new Set<string>();
	const timers = new Set<unknown>();
	const listeners = new Set<() => void>();
	const settledListeners = new Set<(roll: DiceRoll) => void>();
	let latest = new Map<string, DiceRoll>();

	const notify = () => {
		for (const l of [...listeners]) l();
	};
	const index = (list: DiceRoll[]) => {
		const next = new Map<string, DiceRoll>();
		// `list` is newest first: the first roll met for a die is its newest.
		for (const roll of list) {
			for (const d of roll.dice) if (!next.has(d.id)) next.set(d.id, roll);
		}
		latest = next;
	};

	const initial = rolls.list();
	for (const r of initial) seen.add(r.id);
	index(initial);

	const offStore = rolls.subscribe(() => {
		const list = rolls.list();
		index(list);
		const t = now();
		for (const roll of list) {
			if (seen.has(roll.id)) continue;
			seen.add(roll.id);
			if (!roll.track || clock() - roll.at > roll.duration + LATE_GRACE) continue;
			startedAt.set(roll.id, t);
			const handle = setTimer(() => {
				timers.delete(handle);
				notify();
				const current = rolls.get(roll.id) ?? roll;
				for (const l of [...settledListeners]) l(current);
			}, roll.duration + 20);
			timers.add(handle);
		}
		notify();
	});

	const playing = (roll: DiceRoll, t: number): number | null => {
		const start = startedAt.get(roll.id);
		const track = roll.track;
		if (start === undefined || !track || track.frames < 2) return null;
		const frame = ((t - start) / 1000) * track.fps;
		return frame >= 0 && frame < track.frames - 1 ? frame : null;
	};

	return {
		active(dieId, t = now()) {
			const roll = latest.get(dieId);
			if (!roll) return null;
			const frame = playing(roll, t);
			return frame === null ? null : { roll, frame };
		},
		has: (rollId) => rolls.get(rollId) !== undefined,
		isPlaying(rollId, t = now()) {
			const roll = rolls.get(rollId);
			return !!roll && playing(roll, t) !== null;
		},
		latestOf: (dieId) => latest.get(dieId),
		subscribe(listener) {
			listeners.add(listener);
			return () => listeners.delete(listener);
		},
		onSettled(listener) {
			settledListeners.add(listener);
			return () => settledListeners.delete(listener);
		},
		dispose() {
			offStore();
			for (const h of timers) clearTimer(h);
			timers.clear();
			listeners.clear();
			settledListeners.clear();
		},
	};
}

/** The pose of `dieId` at fractional frame `frame` of `roll`, eased between recorded frames. */
export function poseInRoll(roll: DiceRoll, dieId: string, frame: number): DicePose | null {
	const track = roll.track;
	if (!track) return null;
	const a = poseAt(track, dieId, Math.floor(frame));
	const b = poseAt(track, dieId, Math.ceil(frame));
	if (!a || !b) return a ?? b;
	const t = frame - Math.floor(frame);
	return {
		cx: a.cx + (b.cx - a.cx) * t,
		cy: a.cy + (b.cy - a.cy) * t,
		h: a.h + (b.h - a.h) * t,
		orientation: quatSlerp(a.orientation, b.orientation, t),
	};
}

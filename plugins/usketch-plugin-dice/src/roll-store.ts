import type { DiceTrack } from "./simulate.js";

/** Who rolled. */
export interface DiceRoller {
	id: string;
	name?: string;
	/** Their color (cursor / avatar), for the host's look. */
	color?: string;
}

/** One die of a roll and what it showed. */
export interface DiceRollDie {
	id: string;
	kind: string;
	/** The face that counts. */
	label: string;
	/** What it counts for in the total. */
	value: number;
}

/**
 * One roll: who rolled what and what came up, with the recorded track
 * everyone plays back. Kept outside the board's undo history.
 */
export interface DiceRoll {
	id: string;
	/** When it was rolled (the host's clock, milliseconds). */
	at: number;
	by: DiceRoller | null;
	/** The tray the dice were rolled in, when they all were in one. */
	trayId: string | null;
	dice: DiceRollDie[];
	total: number;
	/** How long the track plays, milliseconds. */
	duration: number;
	/**
	 * The recorded movement. Dropped (`null`) from older rolls once the same
	 * dice roll again: only a die's newest roll is played.
	 */
	track: DiceTrack | null;
}

/** How many rolls are kept (the history). */
export const MAX_ROLLS = 30;

/** Where rolls are kept: a synced map beside the shapes ({@link createMapRollStore}). */
export interface DiceRollStore {
	get(id: string): DiceRoll | undefined;
	/** Newest first. */
	list(): DiceRoll[];
	/** Add a roll; older rolls of the same dice lose their track, and the history is cut to {@link MAX_ROLLS}. */
	put(roll: DiceRoll): void;
	subscribe(listener: () => void): () => void;
}

/** The `Y.Map` subset {@link createMapRollStore} uses. */
export interface DiceRollMap {
	get(key: string): unknown;
	set(key: string, value: unknown): unknown;
	delete(key: string): void;
	keys(): IterableIterator<string>;
	observe(listener: () => void): void;
	unobserve(listener: () => void): void;
}

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const isStr = (v: unknown): v is string => typeof v === "string";

function readTrack(v: unknown): DiceTrack | null {
	if (!v || typeof v !== "object") return null;
	const t = v as Partial<Record<keyof DiceTrack, unknown>>;
	if (!isNum(t.fps) || t.fps <= 0 || !isNum(t.frames) || !t.poses || typeof t.poses !== "object") {
		return null;
	}
	const poses: Record<string, number[]> = {};
	for (const [id, list] of Object.entries(t.poses as Record<string, unknown>)) {
		if (Array.isArray(list) && list.every(isNum)) poses[id] = list;
	}
	return { fps: t.fps, frames: t.frames, poses };
}

/** A roll as stored, or `undefined` when the value isn't one (another version, a broken write). */
export function readRoll(v: unknown): DiceRoll | undefined {
	if (!v || typeof v !== "object") return undefined;
	const r = v as Partial<Record<keyof DiceRoll, unknown>>;
	if (!isStr(r.id) || !isNum(r.at) || !Array.isArray(r.dice)) return undefined;
	const dice: DiceRollDie[] = r.dice
		.filter(
			(d): d is DiceRollDie =>
				!!d &&
				typeof d === "object" &&
				isStr((d as DiceRollDie).id) &&
				isStr((d as DiceRollDie).kind) &&
				isStr((d as DiceRollDie).label) &&
				isNum((d as DiceRollDie).value),
		)
		.map((d) => ({ id: d.id, kind: d.kind, label: d.label, value: d.value }));
	const by = r.by as Partial<DiceRoller> | null | undefined;
	return {
		id: r.id,
		at: r.at,
		by:
			by && isStr(by.id)
				? {
						id: by.id,
						...(isStr(by.name) ? { name: by.name } : {}),
						...(isStr(by.color) ? { color: by.color } : {}),
					}
				: null,
		trayId: isStr(r.trayId) ? r.trayId : null,
		dice,
		total: isNum(r.total) ? r.total : dice.reduce((s, d) => s + d.value, 0),
		duration: isNum(r.duration) ? Math.max(0, r.duration) : 0,
		track: readTrack(r.track),
	};
}

/** The writes {@link DiceRollStore.put} makes, for any key/value storage. */
function putInto(
	roll: DiceRoll,
	existing: DiceRoll[],
	set: (roll: DiceRoll) => void,
	remove: (id: string) => void,
) {
	set(roll);
	const ids = new Set(roll.dice.map((d) => d.id));
	const older = existing.filter((r) => r.id !== roll.id).sort((a, b) => b.at - a.at);
	for (const r of older) {
		if (r.track && r.dice.some((d) => ids.has(d.id))) set({ ...r, track: null });
	}
	for (const r of older.slice(MAX_ROLLS - 1)) remove(r.id);
}

export interface MapRollStoreOptions {
	/**
	 * Runs the writes of one {@link DiceRollStore.put} together, e.g.
	 * `(fn) => doc.transact(fn)`, so others get them as one update.
	 */
	transact?: (fn: () => void) => void;
}

/** A {@link DiceRollStore} over a synced map, e.g. `doc.getMap("dice")`. */
export function createMapRollStore(
	map: DiceRollMap,
	options: MapRollStoreOptions = {},
): DiceRollStore {
	const transact = options.transact ?? ((fn: () => void) => fn());
	const list = () =>
		[...map.keys()]
			.map((k) => readRoll(map.get(k)))
			.filter((r): r is DiceRoll => !!r)
			.sort((a, b) => b.at - a.at);
	return {
		get: (id) => readRoll(map.get(id)),
		list,
		put(roll) {
			transact(() =>
				putInto(
					roll,
					list(),
					(r) => map.set(r.id, r),
					(id) => map.delete(id),
				),
			);
		},
		subscribe(listener) {
			const observer = () => listener();
			map.observe(observer);
			return () => map.unobserve(observer);
		},
	};
}

/** A {@link DiceRollStore} kept in memory: this browser only (tests, a board without sync). */
export function createMemoryRollStore(): DiceRollStore {
	const rolls = new Map<string, DiceRoll>();
	const listeners = new Set<() => void>();
	const list = () => [...rolls.values()].sort((a, b) => b.at - a.at);
	return {
		get: (id) => rolls.get(id),
		list,
		put(roll) {
			putInto(
				roll,
				list(),
				(r) => rolls.set(r.id, r),
				(id) => rolls.delete(id),
			);
			for (const l of [...listeners]) l();
		},
		subscribe(listener) {
			listeners.add(listener);
			return () => listeners.delete(listener);
		},
	};
}

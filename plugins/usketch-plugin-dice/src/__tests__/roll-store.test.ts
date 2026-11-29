import { describe, expect, it } from "vitest";
import {
	createMapRollStore,
	createMemoryRollStore,
	type DiceRoll,
	type DiceRollMap,
	MAX_ROLLS,
	readRoll,
} from "../roll-store.js";

const roll = (id: string, at: number, dice = ["a"]): DiceRoll => ({
	id,
	at,
	by: null,
	trayId: null,
	dice: dice.map((d) => ({ id: d, kind: "d6", label: "3", value: 3 })),
	total: 3 * dice.length,
	duration: 1000,
	track: {
		fps: 30,
		frames: 1,
		poses: Object.fromEntries(dice.map((d) => [d, [0, 0, 0, 0, 0, 0, 1]])),
	},
});

function fakeMap(): DiceRollMap & { writes: number } {
	const data = new Map<string, unknown>();
	const listeners = new Set<() => void>();
	const fire = () => {
		for (const l of listeners) l();
	};
	return {
		writes: 0,
		get: (k) => data.get(k),
		set(k, v) {
			this.writes++;
			data.set(k, structuredClone(v));
			fire();
		},
		delete(k) {
			data.delete(k);
			fire();
		},
		keys: () => data.keys(),
		observe: (l) => listeners.add(l),
		unobserve: (l) => listeners.delete(l),
	};
}

describe("roll stores", () => {
	it.each([
		["memory", () => createMemoryRollStore()],
		["map", () => createMapRollStore(fakeMap())],
	])("%s: keeps the newest rolls and plays only a die's newest", (_, make) => {
		const store = make();
		store.put(roll("r1", 1, ["a", "b"]));
		store.put(roll("r2", 2, ["b"]));
		expect(store.list().map((r) => r.id)).toEqual(["r2", "r1"]);
		expect(store.get("r1")?.track).toBeNull();
		expect(store.get("r2")?.track).not.toBeNull();
		for (let i = 3; i <= MAX_ROLLS + 5; i++) store.put(roll(`r${i}`, i, [`d${i}`]));
		expect(store.list()).toHaveLength(MAX_ROLLS);
		expect(store.list()[0]?.id).toBe(`r${MAX_ROLLS + 5}`);
	});

	it("tells subscribers about rolls, and runs one put's writes together", () => {
		const map = fakeMap();
		const batches: number[] = [];
		const store = createMapRollStore(map, {
			transact: (fn) => {
				const before = map.writes;
				fn();
				batches.push(map.writes - before);
			},
		});
		let told = 0;
		const off = store.subscribe(() => told++);
		store.put(roll("r1", 1));
		store.put(roll("r2", 2));
		expect(told).toBeGreaterThan(0);
		// The second put rewrites r1 without its track: two writes in one batch.
		expect(batches).toEqual([1, 2]);
		off();
	});

	it("reads back only what looks like a roll", () => {
		expect(readRoll(null)).toBeUndefined();
		expect(readRoll({ id: 1 })).toBeUndefined();
		const r = readRoll({
			id: "x",
			at: 5,
			dice: [{ id: "a", kind: "d6", label: "2", value: 2 }, { bad: 1 }],
		});
		expect(r).toMatchObject({ id: "x", by: null, trayId: null, total: 2, track: null });
		expect(r?.dice).toHaveLength(1);
	});
});

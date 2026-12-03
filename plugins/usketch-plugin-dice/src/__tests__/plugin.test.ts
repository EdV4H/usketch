import {
	createActionRegistry,
	createCommandRegistry,
	createEventBus,
	createServiceRegistry,
	createShapeRegistry,
	createToolRegistry,
} from "@edv4h/usketch-core";
import type { PluginContext, ShapeData } from "@edv4h/usketch-shared";
import { createBoardStore } from "@edv4h/usketch-store";
import { createElement, isValidElement, type ReactElement, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DICE_TYPE, diceCenter, readDiceMeta } from "../dice-shape.js";
import { orientationShowing, readFace } from "../hull.js";
import { createDicePlugin, DICE_SETTLED_EVENT, type DiceSettledEvent } from "../plugin.js";
import { isDiceRolling, rollTray, trayDice } from "../roll.js";
import { createMemoryRollStore } from "../roll-store.js";
import { addDiceTray, addDie, getDiceApi } from "../service.js";
import { createDiceSpecs, STANDARD_DICE } from "../spec.js";
import { isOnTrayFloor, TRAY_TYPE } from "../tray-shape.js";

function seeded(seed: number) {
	let s = seed >>> 0;
	return () => {
		s = (s * 1664525 + 1013904223) >>> 0;
		return s / 2 ** 32;
	};
}

function harness(opts: Parameters<typeof createDicePlugin>[0] = {}) {
	const store = createBoardStore();
	const events = createEventBus();
	const ctx = {
		store,
		shapes: createShapeRegistry(),
		tools: createToolRegistry(),
		actions: createActionRegistry(),
		commands: createCommandRegistry(),
		services: createServiceRegistry(),
		events,
	} as unknown as PluginContext;
	const rolls = opts.rolls ?? createMemoryRollStore();
	const dispose = createDicePlugin({
		random: seeded(42),
		roller: () => ({ id: "me", name: "Me" }),
		...opts,
		rolls,
	}).setup(ctx) as () => void;
	const api = getDiceApi(ctx.services);
	if (!api) throw new Error("service not provided");
	return { store, ctx, api, rolls, dispose };
}

const action = (ctx: PluginContext, id: string) => {
	const a = ctx.actions.get(id);
	if (!a) throw new Error(`no action ${id}`);
	return a;
};

const dice = (store: ReturnType<typeof createBoardStore>) =>
	[...store.getShapes().values()].filter((s) => s.type === DICE_TYPE);

/**
 * Expand an element the way Satori does for a PNG export: call each function
 * component straight away (no React renderer, so a hook throws) and collect the
 * host element types and text it ends up with.
 */
function expandForExport(node: ReactNode, out = { types: [] as string[], text: [] as string[] }) {
	if (node === null || node === undefined || typeof node === "boolean") return out;
	if (typeof node === "string" || typeof node === "number") {
		out.text.push(String(node));
		return out;
	}
	if (Array.isArray(node)) {
		for (const child of node) expandForExport(child, out);
		return out;
	}
	if (!isValidElement(node)) return out;
	const el = node as ReactElement<{ children?: ReactNode }>;
	if (typeof el.type === "function") {
		return expandForExport((el.type as (p: unknown) => ReactNode)(el.props), out);
	}
	if (typeof el.type === "string") out.types.push(el.type);
	return expandForExport(el.props.children, out);
}

beforeEach(() => {
	vi.useFakeTimers();
});
afterEach(() => {
	vi.useRealTimers();
});

describe("createDicePlugin", () => {
	it("registers the die, the tray (a container for dice only), the actions and the service", () => {
		const { ctx } = harness();
		expect(ctx.shapes.get(DICE_TYPE)).toBeDefined();
		const container = ctx.shapes.get(TRAY_TYPE)?.container;
		expect(container).toMatchObject({ autoAttach: true, attachHit: "center" });
		const tray = { type: TRAY_TYPE } as ShapeData;
		expect(container?.accepts?.({ type: DICE_TYPE } as ShapeData, tray)).toBe(true);
		expect(container?.accepts?.({ type: "sticky" } as ShapeData, tray)).toBe(false);
		expect(ctx.actions.getOrdered().map((a) => a.id)).toEqual(
			expect.arrayContaining(["dice:add-tray", "dice:roll", "dice:add"]),
		);
	});

	it("adds a tray with two d6 in it as one undoable step", () => {
		const { store, ctx } = harness();
		action(ctx, "dice:add-tray").run({});
		const [tray] = [...store.getShapes().values()].filter((s) => s.type === TRAY_TYPE);
		if (!tray) throw new Error("no tray");
		expect(store.getSelection()).toEqual(new Set([tray.id]));
		const inside = dice(store);
		expect(inside).toHaveLength(2);
		for (const d of inside) {
			expect(d.parentId).toBe(tray.id);
			expect(isOnTrayFloor(tray, diceCenter(d))).toBe(true);
		}
		ctx.commands.undo();
		expect(store.getShapes().size).toBe(0);
	});

	it("shakes a tray: the dice stop inside it, the result is written once and not undoable", async () => {
		const { store, ctx, api, rolls } = harness();
		action(ctx, "dice:add-tray").run({});
		const [tray] = [...store.getShapes().values()].filter((s) => s.type === TRAY_TYPE);
		if (!tray) throw new Error("no tray");
		const roll = await rollTray(store, tray.id);
		if (!roll) throw new Error("nothing rolled");
		expect(roll.trayId).toBe(tray.id);
		expect(roll.by).toEqual({ id: "me", name: "Me" });
		expect(roll.dice).toHaveLength(2);
		expect(roll.total).toBe(roll.dice.reduce((s, d) => s + d.value, 0));
		for (const d of dice(store)) {
			const meta = readDiceMeta(d, STANDARD_DICE.d6);
			expect(d.parentId).toBe(tray.id);
			expect(isOnTrayFloor(tray, diceCenter(d))).toBe(true);
			expect(meta.rollId).toBe(roll.id);
			expect(meta.value).toBe(readFace(STANDARD_DICE.d6, meta.orientation).label);
			expect(roll.dice.find((r) => r.id === d.id)?.label).toBe(meta.value);
		}
		expect(rolls.list().map((r) => r.id)).toEqual([roll.id]);
		expect(api.history()[0]?.id).toBe(roll.id);
		// Undo takes back the tray (the one command), not the roll.
		ctx.commands.undo();
		expect(store.getShapes().size).toBe(0);
	});

	it("drops an added die into the tray without making it the tray's result", async () => {
		const { store, ctx, rolls } = harness();
		action(ctx, "dice:add-tray").run({});
		const [tray] = [...store.getShapes().values()].filter((s) => s.type === TRAY_TYPE);
		if (!tray) throw new Error("no tray");
		await action(ctx, "dice:add").run({ kind: "d20" });
		const added = dice(store).find((d) => readDiceMeta(d).kind === "d20");
		expect(added?.parentId).toBe(tray.id);
		const [drop] = rolls.list();
		expect(drop?.dice.map((d) => d.id)).toEqual([added?.id]);
		expect(drop?.trayId).toBeNull();
		// Shaking the tray afterwards is the tray's roll.
		await vi.advanceTimersByTimeAsync(20_000);
		const roll = await rollTray(store, tray.id);
		expect(roll?.trayId).toBe(tray.id);
		expect(roll?.dice).toHaveLength(3);
	});

	it("plays a fresh roll, holds the dice while it plays, then tells everyone it has settled", async () => {
		const { store, ctx, api } = harness();
		const settled: DiceSettledEvent[] = [];
		ctx.events.on(DICE_SETTLED_EVENT, (e: DiceSettledEvent) => settled.push(e));
		const [tray] = api.addTray({ x: 0, y: 0 });
		if (!tray) throw new Error("no tray");
		const roll = await api.rollTray(tray.id);
		if (!roll) throw new Error("nothing rolled");
		const [first] = roll.dice;
		if (!first) throw new Error("no dice");
		expect(isDiceRolling(store, first.id)).toBe(true);
		expect(await api.rollTray(tray.id)).toBeNull();
		vi.advanceTimersByTime(roll.duration + 50);
		expect(settled).toEqual([{ roll, local: true }]);
	});

	it("doesn't play rolls that were there when the board opened", async () => {
		const first = harness();
		const [tray] = first.api.addTray({ x: 0, y: 0 });
		if (!tray) throw new Error("no tray");
		const roll = await first.api.rollTray(tray.id);
		first.dispose();
		const again = harness({ rolls: first.rolls });
		for (const d of roll?.dice ?? []) {
			again.store.addShape(first.store.getShape(d.id) as ShapeData);
			expect(isDiceRolling(again.store, d.id)).toBe(false);
		}
	});

	it("lets a decider pick the faces, keeping the tumble", async () => {
		const { store, api } = harness({ decide: (list) => list.map(() => 2) });
		const [tray] = api.addTray({ x: 0, y: 0, kinds: ["d20", "d6"] });
		if (!tray) throw new Error("no tray");
		const roll = await api.rollTray(tray.id);
		expect(roll?.dice.map((d) => d.label).sort()).toEqual(
			[STANDARD_DICE.d20.labels[2], STANDARD_DICE.d6.labels[2]].sort(),
		);
		for (const d of trayDice(store, tray.id)) {
			const meta = readDiceMeta(d);
			const spec = meta.kind === "d20" ? STANDARD_DICE.d20 : STANDARD_DICE.d6;
			expect(readFace(spec, meta.orientation).index).toBe(2);
		}
	});

	it("tosses a die on its own where it lies and leaves it off any tray", async () => {
		const { store, api } = harness();
		const die = await api.addDie("d8", { cx: 1000, cy: 1000 });
		if (!die) throw new Error("no die");
		expect(die.parentId).toBeUndefined();
		// Still falling: wait for the drop to finish playing.
		expect(await api.roll([die.id])).toBeNull();
		vi.advanceTimersByTime(7000);
		const roll = await api.roll([die.id]);
		expect(roll?.trayId).toBeNull();
		const after = store.getShape(die.id);
		expect(
			after && Math.hypot(diceCenter(after).x - 1000, diceCenter(after).y - 1000),
		).toBeLessThan(600);
	});

	it("throws a flicked die and only moves one that was stopped before the drop", async () => {
		const { store, ctx } = harness();
		let t = 0;
		vi.spyOn(performance, "now").mockImplementation(() => t);
		store.addShape({
			id: "d",
			type: DICE_TYPE,
			x: 0,
			y: 0,
			width: 48,
			height: 48,
			style: {},
			meta: { kind: "d6", orientation: orientationShowing(STANDARD_DICE.d6, 0) },
		} as unknown as ShapeData);
		const drag = (step: number, pauseBeforeUp: number) => {
			ctx.events.emit("canvas:pointerdown", { worldPoint: { x: 24, y: 24 } });
			for (let i = 1; i <= 5; i++) {
				t += 16;
				ctx.events.emit("canvas:pointermove", { worldPoint: { x: 24 + i * step, y: 24 } });
				store.updateShape("d", { x: i * step });
			}
			t += pauseBeforeUp;
			ctx.events.emit("canvas:pointerup", { worldPoint: { x: 24 + 5 * step, y: 24 } });
			// The move command puts the die back and moves it again on commit.
			store.updateShape("d", { x: 0 });
			store.updateShape("d", { x: 5 * step });
			ctx.events.emit("shapes:move-end", { shapeIds: ["d"] });
		};
		// A drag that stops before the drop: just a move, however fast it went.
		drag(30, 400);
		await vi.advanceTimersByTimeAsync(1);
		expect(readDiceMeta(store.getShape("d") as ShapeData).rollId).toBeUndefined();
		// A slow drag let go while moving: still a move.
		drag(2, 0);
		await vi.advanceTimersByTimeAsync(1);
		expect(readDiceMeta(store.getShape("d") as ShapeData).rollId).toBeUndefined();
		// A flick: still moving fast at the drop.
		drag(30, 0);
		await vi.advanceTimersByTimeAsync(1);
		expect(readDiceMeta(store.getShape("d") as ShapeData).rollId).toBeDefined();
	});

	it("doesn't play a roll that arrives long after it was made (a late sync)", async () => {
		const rolls = createMemoryRollStore();
		const { api, ctx } = harness({ rolls });
		const settled: unknown[] = [];
		ctx.events.on(DICE_SETTLED_EVENT, (e) => settled.push(e));
		rolls.put({
			id: "old",
			at: Date.now() - 60_000,
			by: null,
			trayId: null,
			dice: [{ id: "x", kind: "d6", label: "4", value: 4 }],
			total: 4,
			duration: 1500,
			track: { fps: 30, frames: 2, poses: { x: [0, 0, 24, 0, 0, 0, 1, 0, 0, 24, 0, 0, 0, 1] } },
		});
		expect(api.isRolling("x")).toBe(false);
		vi.advanceTimersByTime(5000);
		expect(settled).toEqual([]);
	});

	it("fails the roll when the decider asks for a face the die can't show", async () => {
		const { store, api } = harness({ decide: (list) => list.map(() => 99) });
		const [tray] = api.addTray({ x: 0, y: 0 });
		if (!tray) throw new Error("no tray");
		const before = trayDice(store, tray.id).map((d) => ({ ...d }));
		await expect(api.rollTray(tray.id)).rejects.toThrow(/face 99/);
		expect(trayDice(store, tray.id)).toEqual(before);
		expect(api.history()).toEqual([]);
		// The dice aren't stuck as rolling.
		expect(before.some((d) => api.isRolling(d.id))).toBe(false);
	});

	it("leaves a die that was moved while the decider ran where it was put", async () => {
		let release: (faces: number[]) => void = () => {};
		const { store, api } = harness({
			decide: () => new Promise<number[]>((resolve) => (release = resolve)),
		});
		const [tray, a, b] = api.addTray({ x: 0, y: 0 });
		if (!tray || !a || !b) throw new Error("no tray");
		const rolling = api.rollTray(tray.id);
		store.updateShape(a.id, { x: 2000, y: 2000 });
		release([0, 0]);
		const roll = await rolling;
		expect(roll?.dice.map((d) => d.id)).toEqual([b.id]);
		expect(store.getShape(a.id)).toMatchObject({ x: 2000, y: 2000 });
		expect(readDiceMeta(store.getShape(a.id) as ShapeData).rollId).toBeUndefined();
	});

	it("rolls nothing on a read-only board", async () => {
		const { store, api } = harness();
		const [tray] = api.addTray({ x: 0, y: 0 });
		store.setReadOnly?.(true);
		expect(await api.rollTray(tray?.id ?? "")).toBeNull();
	});
	it("draws dice and a tray for image export without hooks or SVG text", async () => {
		const { store, ctx, api } = harness();
		const [tray, a] = api.addTray({ x: 0, y: 0 });
		if (!tray || !a) throw new Error("no tray");
		const roll = await api.rollTray(tray.id);
		const trayDef = ctx.shapes.get(TRAY_TYPE);
		const dieDef = ctx.shapes.get(DICE_TYPE);
		if (!trayDef?.renderForExport || !dieDef?.renderForExport) throw new Error("no export look");
		const trayOut = expandForExport(trayDef.renderForExport(store.getShape(tray.id) as ShapeData));
		// The tray shows its last result.
		expect(trayOut.text.join("")).toContain(String(roll?.total));
		const dieOut = expandForExport(dieDef.renderForExport(store.getShape(a.id) as ShapeData));
		expect(dieOut.types).not.toContain("text");
		expect(dieOut.text).toContain(readDiceMeta(store.getShape(a.id) as ShapeData).value);
	});

	it("uses the host's export looks when given", async () => {
		const { store, ctx, api } = harness({
			renderTrayForExport: ({ lastRoll }) =>
				createElement("span", null, `tray ${lastRoll?.total ?? "-"}`),
		});
		const [tray] = api.addTray({ x: 0, y: 0 });
		if (!tray) throw new Error("no tray");
		const out = expandForExport(
			ctx.shapes.get(TRAY_TYPE)?.renderForExport?.(store.getShape(tray.id) as ShapeData),
		);
		expect(out.text.join("")).toBe("tray -");
	});
});

describe("addDiceTray / addDie", () => {
	it("add a tray with dice and a die in it as undoable steps when given commands", async () => {
		const { store, ctx } = harness();
		const deps = { store, specs: createDiceSpecs(), commands: ctx.commands, random: seeded(1) };
		const [tray, ...inside] = addDiceTray(deps, { x: 0, y: 0, kinds: ["d6", "d20"] });
		if (!tray) throw new Error("no tray");
		expect(inside.map((d) => readDiceMeta(d).kind)).toEqual(["d6", "d20"]);
		expect(store.getShapes().size).toBe(3);
		const die = await addDie(deps, "d8", { trayId: tray.id });
		expect(die?.parentId).toBe(tray.id);
		expect(store.getShapes().size).toBe(4);
		ctx.commands.undo();
		expect(store.getShapes().size).toBe(3);
		ctx.commands.undo();
		expect(store.getShapes().size).toBe(0);
	});

	it("add directly without commands, and add nothing for an unknown kind or a non-tray", async () => {
		const { store, ctx } = harness();
		const deps = { store, specs: createDiceSpecs() };
		const [tray] = addDiceTray(deps, { x: 0, y: 0, kinds: ["d6"] });
		if (!tray) throw new Error("no tray");
		expect(store.getShapes().size).toBe(2);
		expect(ctx.commands.canUndo()).toBe(false);
		expect(await addDie(deps, "d7", { trayId: tray.id })).toBeUndefined();
		const [die] = dice(store);
		expect(await addDie(deps, "d6", { trayId: die?.id ?? "" })).toBeUndefined();
		expect(store.getShapes().size).toBe(2);
	});
});

import type {
	BoardStore,
	HudSettingsDescriptor,
	PluginContext,
	ShapeData,
	StoreEvent,
} from "@edv4h/usketch-shared";
import { describe, expect, it } from "vitest";
import { createStartPositionPlugin } from "../plugin.js";
import { START_POSITION_TYPE } from "../start-position-shape.js";

/** A store that fires shape mutations like the real board store does. */
function setup() {
	const shapes = new Map<string, ShapeData>();
	const listeners = new Set<(e: StoreEvent) => void>();
	const emit = (e: StoreEvent) => {
		for (const l of listeners) l(e);
	};
	const store = {
		getShapes: () => shapes,
		getShape: (id: string) => shapes.get(id),
		getViewport: () => ({ x: 0, y: 0, zoom: 1 }),
		onMutation: (l: (e: StoreEvent) => void) => {
			listeners.add(l);
			return () => listeners.delete(l);
		},
		addShape: (s: ShapeData) => {
			shapes.set(s.id, s);
			emit({ type: "shape:added", payload: { id: s.id, ids: [s.id] } });
		},
		updateShape: (id: string, patch: Partial<ShapeData>) => {
			const before = shapes.get(id);
			if (!before) return;
			const after = { ...before, ...patch, id };
			shapes.set(id, after);
			emit({ type: "shape:updated", payload: { id, ids: [id], before, after } });
		},
		deleteShape: (id: string) => {
			if (shapes.delete(id)) emit({ type: "shape:removed", payload: { id, ids: [id] } });
		},
	} as unknown as BoardStore;
	let settings: HudSettingsDescriptor | undefined;
	const noop = () => () => {};
	const ctx = {
		store,
		shapes: { register: noop },
		hud: {
			registerSettings: (d: HudSettingsDescriptor) => {
				settings = d;
				return () => {};
			},
		},
		actions: { register: noop },
		events: { on: noop, emit: () => {} },
	} as unknown as PluginContext;
	const dispose = createStartPositionPlugin().setup(ctx);
	if (!settings) throw new Error("settings not registered");
	return { store, settings, dispose };
}

const rect = (id: string): ShapeData =>
	({ id, type: "rectangle", x: 0, y: 0, width: 10, height: 10 }) as ShapeData;

describe("start-position HUD settings subscribe", () => {
	it("ignores other shapes being added or moved", () => {
		const { store, settings, dispose } = setup();
		store.addShape(rect("a"));
		let calls = 0;
		settings.subscribe(() => calls++);
		store.addShape(rect("b"));
		store.updateShape("a", { x: 5 });
		expect(calls).toBe(0);
		dispose?.();
	});

	it("re-reads when the start-position shape is added, edited or removed", () => {
		const { store, settings, dispose } = setup();
		let calls = 0;
		settings.subscribe(() => calls++);
		settings.set("x", 120); // creates the shape, then writes its start
		expect(calls).toBe(2);
		expect(settings.get("x")).toBe(120);
		settings.set("autoApply", false);
		expect(calls).toBe(3);
		const id = [...store.getShapes().values()].find((s) => s.type === START_POSITION_TYPE)?.id;
		store.deleteShape(id as string);
		expect(calls).toBe(4);
		expect(settings.get("x")).toBe(0);
		dispose?.();
	});
});

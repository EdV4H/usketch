import {
	type BoardStore,
	defineService,
	type ServiceRegistry,
	type ShapeData,
} from "@edv4h/usketch-shared";
import { createDiceShape, diceSize } from "./dice-shape.js";
import {
	diceEnvOf,
	isDiceRolling,
	rollDice,
	rollDiceWith,
	rollSelection,
	rollTray,
	secureRandom,
	throwDice,
} from "./roll.js";
import type { DiceRoll } from "./roll-store.js";
import type { DiceSpec, DiceSpecs } from "./spec.js";
import { type CreateTrayShapeParams, createTrayShape, isTray, trayFloor } from "./tray-shape.js";

/**
 * A new tray and the dice in it (`[tray, ...dice]`), laid out in a row across
 * its floor. Add them in one command so undo takes them together.
 */
export function createTrayWithDice(
	params: CreateTrayShapeParams & { kinds: readonly string[]; specs: DiceSpecs },
	random: () => number = secureRandom,
): ShapeData[] {
	const tray = createTrayShape(params);
	const floor = trayFloor(tray);
	const specs = params.kinds.map((k) => params.specs.get(k)).filter((s): s is DiceSpec => !!s);
	const step = floor.width / (specs.length + 1);
	const dice = specs.map((spec, i) =>
		createDiceShape({
			cx: floor.x + step * (i + 1),
			cy: floor.y + floor.height / 2 + (i % 2 ? 1 : -1) * Math.min(20, floor.height / 6),
			spec,
			spin: random() * Math.PI * 2,
			parentId: tray.id,
		}),
	);
	return [tray, ...dice];
}

/** Somewhere on a tray's floor where a die of `spec` fits, chosen at random. */
export function spotOnTray(
	tray: Pick<ShapeData, "x" | "y" | "width" | "height">,
	spec: DiceSpec,
	random: () => number = secureRandom,
): { x: number; y: number } {
	const f = trayFloor(tray);
	const m = Math.min(diceSize(spec) / 2, f.width / 2, f.height / 2);
	return {
		x: f.x + m + random() * Math.max(0, f.width - m * 2),
		y: f.y + m + random() * Math.max(0, f.height - m * 2),
	};
}

/** The dice plugin's host-facing operations (store-bound). */
export interface DiceApi {
	/** Kinds of dice this board knows (the standard ones and the host's). */
	kinds(): readonly string[];
	spec(kind: string): DiceSpec | undefined;
	/** Add a tray with dice in it (not undoable; wrap `createTrayWithDice` in an add command for undo). */
	addTray(params: CreateTrayShapeParams & { kinds?: readonly string[] }): ShapeData[];
	/**
	 * Add a die and drop it in (not undoable). Into `trayId`'s tray, or at a point.
	 * Resolves once it has been dropped; `undefined` for an unknown kind or a shape that isn't a tray.
	 */
	addDie(
		kind: string,
		at: { trayId: string } | { cx: number; cy: number },
	): Promise<ShapeData | undefined>;
	/** Toss dice where they lie. */
	roll(ids: readonly string[]): Promise<DiceRoll | null>;
	/** Shake a tray's dice. */
	rollTray(trayId: string): Promise<DiceRoll | null>;
	/** Throw dice along the board, `velocity` in pixels per second. */
	throw(ids: readonly string[], velocity: { x: number; y: number }): Promise<DiceRoll | null>;
	/** Trays shake their dice and loose dice hop, all in one roll. */
	rollSelection(ids: readonly string[]): Promise<DiceRoll | null>;
	isRolling(dieId: string): boolean;
	/** The kept rolls, newest first. */
	history(): DiceRoll[];
	/** Told when a roll is written (here or by someone else). */
	subscribe(listener: () => void): () => void;
}

export const diceService = defineService<DiceApi>("usketch-plugin-dice");

export function createDiceApi(
	store: BoardStore,
	specs: DiceSpecs,
	defaultKinds: readonly string[],
): DiceApi {
	const env = () => diceEnvOf(store);
	return {
		kinds: () => specs.kinds(),
		spec: (kind) => specs.get(kind),
		addTray(params) {
			const shapes = createTrayWithDice(
				{ ...params, kinds: params.kinds ?? defaultKinds, specs },
				env()?.random,
			);
			for (const s of shapes) store.addShape(s);
			return shapes;
		},
		async addDie(kind, at) {
			const spec = specs.get(kind);
			if (!spec) return undefined;
			const tray = "trayId" in at ? store.getShape(at.trayId) : undefined;
			if ("trayId" in at && !isTray(tray)) return undefined;
			const c = tray
				? spotOnTray(tray, spec, env()?.random)
				: "cx" in at
					? { x: at.cx, y: at.cy }
					: undefined;
			if (!c) return undefined;
			const die = createDiceShape({ cx: c.x, cy: c.y, spec, parentId: tray?.id });
			store.addShape(die);
			await rollDiceWith(store, [{ id: die.id, how: { kind: "drop" } }]);
			return store.getShape(die.id);
		},
		roll: (ids) => rollDice(store, ids),
		rollTray: (id) => rollTray(store, id),
		throw: (ids, velocity) => throwDice(store, ids, velocity),
		rollSelection: (ids) => rollSelection(store, ids),
		isRolling: (id) => isDiceRolling(store, id),
		history: () => env()?.rolls.list() ?? [],
		subscribe: (listener) => env()?.rolls.subscribe(listener) ?? (() => {}),
	};
}

/** Host accessor: `getDiceApi(app.services)?.rollTray(id)`. */
export function getDiceApi(services: ServiceRegistry): DiceApi | undefined {
	return diceService.get(services);
}

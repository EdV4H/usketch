import {
	type BoardStore,
	type Command,
	type CommandRegistry,
	defineService,
	type ServiceRegistry,
	type ShapeData,
} from "@edv4h/usketch-shared";
import { createAddShapeCommand, createAddShapesCommand } from "@edv4h/usketch-store";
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

/** What {@link addDiceTray} and {@link addDie} work on. */
export interface DiceOpsDeps {
	store: BoardStore;
	specs: DiceSpecs;
	/** Run the add as one undoable command. Omitted: the shapes are added directly (not undoable). */
	commands?: CommandRegistry;
	/** In [0, 1). Default: the platform's secure generator. */
	random?: () => number;
}

function run(deps: DiceOpsDeps, command: Command): void {
	if (deps.commands) deps.commands.execute(command);
	else command.execute();
}

/**
 * Add a tray with dice of `kinds` in it ({@link createTrayWithDice}) as one step,
 * so undo takes them together. Returns `[tray, ...dice]`.
 */
export function addDiceTray(
	deps: DiceOpsDeps,
	params: CreateTrayShapeParams & { kinds: readonly string[] },
): ShapeData[] {
	const shapes = createTrayWithDice({ ...params, specs: deps.specs }, deps.random);
	run(deps, createAddShapesCommand(deps.store, shapes));
	return shapes;
}

/**
 * Add a die of `kind` and drop it in: into `trayId`'s tray (somewhere on its floor),
 * or at a point. Adding is undoable when `deps.commands` is given; the drop is a roll
 * (outside undo). Resolves once it has been dropped; `undefined` (nothing added) for
 * an unknown kind or a shape that isn't a tray.
 */
export async function addDie(
	deps: DiceOpsDeps,
	kind: string,
	at: { trayId: string } | { cx: number; cy: number },
): Promise<ShapeData | undefined> {
	const { store } = deps;
	const spec = deps.specs.get(kind);
	if (!spec) return undefined;
	const tray = "trayId" in at ? store.getShape(at.trayId) : undefined;
	if ("trayId" in at && !isTray(tray)) return undefined;
	const c = tray
		? spotOnTray(tray, spec, deps.random)
		: "cx" in at
			? { x: at.cx, y: at.cy }
			: undefined;
	if (!c) return undefined;
	const die = createDiceShape({ cx: c.x, cy: c.y, spec, parentId: tray?.id });
	run(deps, createAddShapeCommand(store, die));
	await rollDiceWith(store, [{ id: die.id, how: { kind: "drop" } }]);
	return store.getShape(die.id);
}

/** The dice plugin's host-facing operations (store-bound). */
export interface DiceApi {
	/** Kinds of dice this board knows (the standard ones and the host's). */
	kinds(): readonly string[];
	spec(kind: string): DiceSpec | undefined;
	/** Add a tray with dice in it (not undoable; call `addDiceTray` with `commands` for undo). */
	addTray(params: CreateTrayShapeParams & { kinds?: readonly string[] }): ShapeData[];
	/**
	 * Add a die and drop it in (not undoable; `addDie` with `commands` for undo). Into `trayId`'s tray, or at a point.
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
	const deps = (): DiceOpsDeps => ({ store, specs, random: env()?.random });
	return {
		kinds: () => specs.kinds(),
		spec: (kind) => specs.get(kind),
		addTray: (params) => addDiceTray(deps(), { ...params, kinds: params.kinds ?? defaultKinds }),
		addDie: (kind, at) => addDie(deps(), kind, at),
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

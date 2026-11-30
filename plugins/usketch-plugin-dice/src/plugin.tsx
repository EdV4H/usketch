import { createResize, getBounds } from "@edv4h/usketch-shape-utils";
import {
	getScreenSize,
	isPermitted,
	isReadOnly,
	PERMISSIONS,
	type PluginContext,
	permissionsOf,
	type ShapeData,
	screenToWorld,
	type UsketchPlugin,
	withRotation,
} from "@edv4h/usketch-shared";
import { createAddShapeCommand, createAddShapesCommand } from "@edv4h/usketch-store";
import type { ReactElement } from "react";
import { createDiceShape, DICE_TYPE, diceCenter, isDice, readDiceMeta } from "./dice-shape.js";
import { setupFlick } from "./flick.js";
import { createPlayback } from "./playback.js";
import { DefaultDie, type DiceRenderProps, DiceView, ExportDie } from "./render-die.js";
import { DefaultTray, type DiceTrayRenderProps, DiceTrayView } from "./render-tray.js";
import {
	bindDice,
	canRollSelection,
	type DiceDecider,
	rollDice,
	rollDiceWith,
	rollSelection,
	secureRandom,
	throwDice,
} from "./roll.js";
import {
	createMemoryRollStore,
	type DiceRoll,
	type DiceRoller,
	type DiceRollStore,
} from "./roll-store.js";
import { createDiceApi, createTrayWithDice, diceService, spotOnTray } from "./service.js";
import { createDiceSpecs, type DiceSpec } from "./spec.js";
import {
	createTrayShape,
	DEFAULT_TRAY_SIZE,
	isTray,
	MIN_TRAY_SIZE,
	readTrayMeta,
	TRAY_TYPE,
	TRAY_WALL,
} from "./tray-shape.js";

/** Emitted on `ctx.events` in every browser when a roll it played comes to rest. */
export const DICE_SETTLED_EVENT = "dice:settled";

export interface DiceSettledEvent {
	roll: DiceRoll;
	/** Whether this browser's user rolled it. */
	local: boolean;
}

export interface CreateDicePluginOptions {
	/**
	 * Kinds of dice on top of the standard ones (`d4` … `d20`, `d100`). One with a
	 * standard `kind` replaces it, e.g. to match a 3D model's own face table.
	 */
	specs?: readonly DiceSpec[];
	/**
	 * Where rolls are kept. Pass `createMapRollStore(doc.getMap("dice"))` so
	 * everyone plays the same rolls; the default keeps them in this browser only.
	 */
	rolls?: DiceRollStore;
	/** In [0, 1). Default: the platform's secure generator. */
	random?: () => number;
	/** The clock written on rolls (`DiceRoll.at`). Default `Date.now`. */
	clock?: () => number;
	/** Who is rolling (shown with the result). */
	roller?: () => DiceRoller | null;
	/** Pick the faces that come up instead of the physics (e.g. a draw on the server). */
	decide?: DiceDecider;
	/** A die's look. Default: the solid drawn flat from above with its numbers. */
	renderDie?: (props: DiceRenderProps) => ReactElement;
	/**
	 * Static look for image export: no hooks, and only what Satori draws for a
	 * PNG (no SVG `<text>`). Default: `renderDie` when one is passed, else
	 * {@link ExportDie}.
	 */
	renderDieForExport?: (props: DiceRenderProps) => ReactElement;
	/** A tray's look. Default: a box with walls, a felt floor and the last result. */
	renderTray?: (props: DiceTrayRenderProps) => ReactElement;
	/**
	 * Static look of a tray for image export (no hooks; Satori draws it for a PNG),
	 * with its last result. Default: `renderTray`.
	 */
	renderTrayForExport?: (props: DiceTrayRenderProps) => ReactElement;
	/** What a screen reader hears for a die. Default: `"d6: 4"`, `"d6: rolling"`. */
	describe?: (die: { kind: string; value: string; rolling: boolean }) => string;
	/** Throw dice that are dragged and let go while still moving fast. Default true. */
	flick?: boolean | { minSpeed?: number };
	/** Toss a die when it is double-clicked. Default true. */
	rollOnDoubleClick?: boolean;
	/** The dice a new tray comes with. Default two d6. */
	trayDice?: readonly string[];
	/** Told in every browser when a roll it played comes to rest. */
	onSettled?: (event: DiceSettledEvent) => void;
}

/** A roll that failed (the decider threw, say) is dropped; nothing on the board changed. */
const reportRollError = (error: unknown) => {
	console.error("[usketch-plugin-dice] The roll failed:", error);
};

const DEFAULT_DESCRIBE = ({
	kind,
	value,
	rolling,
}: {
	kind: string;
	value: string;
	rolling: boolean;
}) => (rolling ? `${kind}: rolling` : `${kind}: ${value}`);

/**
 * Dice for the board: **dice** (`dice`) that tumble when tossed, thrown or
 * shaken, and **dice trays** (`dice-tray`), boxes with walls and a soft floor
 * that keep them close. Whoever rolls runs the physics to the end and writes
 * the track and where the dice stop in one go (outside undo); everyone plays
 * the same tumble back.
 *
 * Needs `@edv4h/usketch-plugin-container` (the tray holds its dice as
 * children). Register this plugin after it.
 */
export function createDicePlugin(opts: CreateDicePluginOptions = {}): UsketchPlugin {
	const renderDie = opts.renderDie ?? ((props) => <DefaultDie {...props} />);
	const renderDieForExport =
		opts.renderDieForExport ?? (opts.renderDie ? renderDie : (props) => <ExportDie {...props} />);
	const renderTray = opts.renderTray ?? ((props) => <DefaultTray {...props} />);
	const renderTrayForExport = opts.renderTrayForExport ?? renderTray;
	const describe = opts.describe ?? DEFAULT_DESCRIBE;
	const trayKinds = opts.trayDice ?? ["d6", "d6"];

	return {
		id: "usketch-plugin-dice",
		name: "サイコロ",

		setup(ctx: PluginContext) {
			const specs = createDiceSpecs(opts.specs);
			const rolls = opts.rolls ?? createMemoryRollStore();
			const clock = opts.clock ?? Date.now;
			const playback = createPlayback(rolls, { clock });
			const random = opts.random ?? secureRandom;
			const roller = opts.roller ?? (() => null);
			const unbind = bindDice(ctx.store, {
				specs,
				rolls,
				playback,
				random,
				now: clock,
				roller,
				decide: opts.decide,
			});
			const canEdit = () =>
				!isReadOnly(ctx.store) && isPermitted(permissionsOf(ctx), PERMISSIONS.pageEdit);

			const dieSpec = (shape: ShapeData) => specs.get(readDiceMeta(shape).kind);
			const staticProps = (shape: ShapeData): DiceRenderProps | null => {
				const spec = dieSpec(shape);
				if (!spec) return null;
				const meta = readDiceMeta(shape, spec);
				return {
					shape,
					spec,
					meta,
					orientation: meta.orientation,
					height: 0,
					rolling: null,
					size: Math.min(shape.width, shape.height),
				};
			};

			ctx.shapes.register(DICE_TYPE, {
				render: (shape) => (
					<DiceView
						shape={shape}
						specs={specs}
						playback={playback}
						render={renderDie}
						describe={describe}
						onDoubleClick={
							opts.rollOnDoubleClick === false
								? undefined
								: () => {
										if (canEdit()) rollDice(ctx.store, [shape.id]).catch(reportRollError);
									}
						}
					/>
				),
				renderForExport: (shape) => {
					const props = staticProps(shape);
					return props ? renderDieForExport(props) : <svg aria-hidden="true" />;
				},
				getBounds,
				// Round enough: the corners of the square are empty board.
				hitTest: (data, point) => {
					const c = diceCenter(data);
					return Math.hypot(point.x - c.x, point.y - c.y) <= Math.min(data.width, data.height) / 2;
				},
				// A die's size is its kind's.
				resize: (data) => data,
				resizable: false,
				rotatable: false,
				createDefault: ({ id, x, y }) => {
					const spec = specs.get("d6");
					if (!spec) throw new Error("d6 missing");
					return createDiceShape({ id, cx: x, cy: y, spec, spin: random() * Math.PI * 2 });
				},
				renderTarget: "html",
				serializeForAi: (data) => {
					const meta = readDiceMeta(data, dieSpec(data));
					return { kind: meta.kind, value: meta.value };
				},
				debugFields: (data) => {
					const meta = readDiceMeta(data, dieSpec(data));
					return { kind: meta.kind, value: meta.value, rollId: meta.rollId ?? "" };
				},
			});

			const trayHit = withRotation((data, point) => {
				const b = getBounds(data);
				return (
					point.x >= b.x && point.x <= b.x + b.width && point.y >= b.y && point.y <= b.y + b.height
				);
			});
			ctx.shapes.register(TRAY_TYPE, {
				render: (tray) => (
					<DiceTrayView tray={tray} rolls={rolls} playback={playback} render={renderTray} />
				),
				// DiceTrayView follows the rolls with hooks, which an export (Satori) can't run:
				// draw the look straight away with the tray's last result.
				renderForExport: (tray) =>
					renderTrayForExport({
						tray,
						meta: readTrayMeta(tray),
						lastRoll: rolls.list().find((r) => r.trayId === tray.id) ?? null,
						rolling: false,
						wall: TRAY_WALL,
					}),
				getBounds,
				hitTest: trayHit,
				resize: createResize(MIN_TRAY_SIZE.width, MIN_TRAY_SIZE.height),
				minSize: MIN_TRAY_SIZE,
				// The walls are physics walls along the board's axes.
				rotatable: false,
				createDefault: ({ id, x, y }) => createTrayShape({ id, x, y }),
				renderTarget: "html",
				// Dice put in the tray become its children and move with it.
				container: {
					selectableChildren: true,
					winsOverBackdrop: true,
					autoAttach: true,
					attachHit: "center",
					accepts: (child) => isDice(child),
				},
				serializeForAi: (data) => ({ label: readTrayMeta(data).label }),
				debugFields: (data) => ({ ...readTrayMeta(data) }),
			});

			const offFlick =
				opts.flick === false
					? () => {}
					: setupFlick(ctx.store, ctx.events, {
							minSpeed: typeof opts.flick === "object" ? opts.flick.minSpeed : undefined,
							onFlick: (ids, velocity) => {
								if (!canEdit()) return;
								// After the drop has been committed (and the container has re-parented).
								setTimeout(() => {
									throwDice(ctx.store, ids, velocity).catch(reportRollError);
								}, 0);
							},
						});

			const offSettled = playback.onSettled((roll) => {
				const me = roller()?.id;
				const event: DiceSettledEvent = { roll, local: !!me && roll.by?.id === me };
				ctx.events.emit(DICE_SETTLED_EVENT, event);
				opts.onSettled?.(event);
			});

			const selectedTray = (): ShapeData | undefined => {
				for (const id of ctx.store.getSelection()) {
					const s = ctx.store.getShape(id);
					if (isTray(s)) return s;
				}
				return undefined;
			};
			const screenCenter = () => {
				const { width, height } = getScreenSize();
				return screenToWorld(width / 2, height / 2, ctx.store.getViewport());
			};

			const offActions = [
				ctx.actions.register({
					id: "dice:add-tray",
					requires: PERMISSIONS.pageEdit,
					label: "Add dice tray",
					group: "Dice",
					run: () => {
						const c = screenCenter();
						const shapes = createTrayWithDice(
							{
								x: c.x - DEFAULT_TRAY_SIZE.width / 2,
								y: c.y - DEFAULT_TRAY_SIZE.height / 2,
								kinds: trayKinds,
								specs,
							},
							random,
						);
						const [tray] = shapes;
						if (!tray) return;
						ctx.commands.execute(createAddShapesCommand(ctx.store, shapes));
						ctx.store.setSelection([tray.id]);
					},
				}),
				ctx.actions.register({
					id: "dice:roll",
					requires: PERMISSIONS.pageEdit,
					label: "Roll",
					group: "Dice",
					isEnabled: () => canRollSelection(ctx.store, ctx.store.getSelection()),
					run: () =>
						rollSelection(ctx.store, [...ctx.store.getSelection()]).then(() => {}, reportRollError),
				}),
				ctx.actions.register({
					id: "dice:add",
					requires: PERMISSIONS.pageEdit,
					label: "Add a die",
					group: "Dice",
					params: [
						{
							name: "kind",
							type: "enum",
							options: specs.kinds().map((value) => ({ value, label: value })),
							default: "d6",
						},
					],
					isEnabled: () => selectedTray() !== undefined,
					run: async ({ kind }) => {
						const tray = selectedTray();
						const spec = typeof kind === "string" ? specs.get(kind) : undefined;
						if (!tray || !spec) return;
						const at = spotOnTray(tray, spec, random);
						const die = createDiceShape({ cx: at.x, cy: at.y, spec, parentId: tray.id });
						// Adding is undoable; the drop that follows is a roll (outside undo).
						ctx.commands.execute(createAddShapeCommand(ctx.store, die));
						await rollDiceWith(ctx.store, [{ id: die.id, how: { kind: "drop" } }]).catch(
							reportRollError,
						);
					},
				}),
			];

			const unprovide = diceService.provide(
				ctx.services,
				createDiceApi(ctx.store, specs, trayKinds),
			);

			return () => {
				offFlick();
				offSettled();
				for (const off of offActions) off();
				unprovide();
				playback.dispose();
				unbind();
			};
		},
	};
}

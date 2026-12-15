import {
	generateId,
	PERMISSIONS,
	type PluginContext,
	type ShapeData,
	type StoreEvent,
	screenCenterWorld,
	type UsketchPlugin,
} from "@edv4h/usketch-shared";
import { createAddShapeCommand } from "@edv4h/usketch-store";
import type { ServerClock } from "@edv4h/usketch-sync";
import {
	displayMs,
	formatDuration,
	isDone,
	resolveTimerKind,
	type TimerType,
} from "./timer-model.js";
import {
	coreOf,
	DEFAULT_MIN_DURATION_MS,
	DEFAULT_TIMER_MIN_SIZE,
	DEFAULT_TIMER_SIZE,
	dispatchTimerShapeAction,
	makeTimerShape,
	registerTimerShape,
	TIMER_SHAPE_TYPE,
	type TimerShapeData,
	type TimerShapeRenderer,
} from "./timer-shape.js";

export interface TimterPluginOptions {
	/** Shared server clock so all users agree on "now". */
	serverClock: ServerClock;
	/** Attribution for created-by (reserved). Defaults to "local". */
	userId?: string;
	/**
	 * Replace the built-in timer-shape visual with a host renderer (theme /
	 * hand-drawn look / design tokens). Receives the shape, its live
	 * {@link TimerCore}, a fresh `serverNow`, and toggle/reset/switchType/adjust
	 * actions. Omit to use the built-in renderer (`defaultRenderTimerShape`),
	 * which you can also import and wrap.
	 */
	renderShape?: TimerShapeRenderer;
	/**
	 * Minimum size the timer shape can be resized to. Defaults to `120×90`.
	 * Raise it when a custom {@link renderShape} needs more room (e.g. a row of
	 * controls that would otherwise wrap).
	 */
	minSize?: { width: number; height: number };
	/** Size of a newly created timer shape (`createDefault` / timer-draw). Defaults to `160×120`. */
	defaultSize?: { width: number; height: number };
	/**
	 * Lower bound (ms) for a countdown's configured duration, enforced by the
	 * `adjust` / `set-duration` actions. Defaults to `60_000` (1 min). Set e.g.
	 * `1_000` to allow sub-minute durations (0:01–).
	 */
	minDurationMs?: number;
}

/**
 * Shared timers as **canvas shapes** (single source of truth). The `timer` shape
 * (see `timer-shape`) is placeable/movable and syncs via the normal shapes map;
 * this plugin additionally surfaces every timer shape in the Debug HUD's Controls
 * dock (group "Timter") — add / per-timer toggle-reset-remove / clear-all — so
 * timers created either way (canvas tool or Controls) appear in one list. All
 * timing is on the shared server clock so users agree on "now".
 */
export function createTimterPlugin(options: TimterPluginOptions): UsketchPlugin {
	return {
		id: "usketch-plugin-timter",
		name: "タイマー",

		setup(ctx: PluginContext) {
			const now = () => options.serverClock.now();
			const minSize = options.minSize ?? DEFAULT_TIMER_MIN_SIZE;
			const defaultSize = options.defaultSize ?? DEFAULT_TIMER_SIZE;
			const minDurationMs = options.minDurationMs ?? DEFAULT_MIN_DURATION_MS;

			// ── Timer shape (placeable, movable) — the source of truth ──
			const disposeShape = registerTimerShape(
				ctx,
				options.serverClock,
				options.userId ?? "local",
				options.renderShape,
				{ minSize, defaultSize, minDurationMs },
			);

			const listTimers = (): TimerShapeData[] =>
				[...ctx.store.getShapes().values()]
					.filter((s): s is TimerShapeData => s.type === TIMER_SHAPE_TYPE)
					.sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0) || a.id.localeCompare(b.id));

			const addTimer = (timerType: TimerType, durationMs?: number) => {
				// Place at the current viewport center.
				const { x: cx, y: cy } = screenCenterWorld(ctx.store);
				const shape = makeTimerShape({
					id: generateId(),
					x: cx - defaultSize.width / 2,
					y: cy - defaultSize.height / 2,
					timerType,
					durationMs,
					serverNow: now(),
					size: defaultSize,
				});
				ctx.commands.execute(createAddShapeCommand(ctx.store, shape as ShapeData));
				ctx.store.setSelection([shape.id]);
			};

			// ── Global actions (Controls → "Timter") ──
			const globalOffs = [
				ctx.actions.register({
					id: "timter:new-countdown",
					requires: PERMISSIONS.pageEdit,
					label: "⏳ カウントダウン追加",
					group: "Timter",
					order: 0,
					params: [{ name: "minutes", type: "number", min: 1, max: 180, step: 1, default: 5 }],
					run: ({ minutes }) => addTimer("countdown", Math.max(1, Number(minutes) || 5) * 60_000),
				}),
				ctx.actions.register({
					id: "timter:new-stopwatch",
					requires: PERMISSIONS.pageEdit,
					label: "⏱ ストップウォッチ追加",
					group: "Timter",
					order: 1,
					run: () => addTimer("stopwatch"),
				}),
				ctx.actions.register({
					id: "timter:clear-all",
					requires: PERMISSIONS.pageEdit,
					label: "✕ 全タイマー削除",
					group: "Timter",
					order: 2,
					isEnabled: () => listTimers().length > 0,
					run: () => {
						for (const t of listTimers()) ctx.store.deleteShape(t.id);
					},
				}),
			];

			// ── Per-timer actions, rebuilt on store change + ticked while running ──
			let perTimerOffs: (() => void)[] = [];
			let tick: ReturnType<typeof setInterval> | null = null;
			// Rebuild only when a timer shape is added, removed or changed: dragging
			// other shapes changes the shapes map once per moved shape per frame, and
			// listing the timers walks every shape. Then only re-register the actions
			// when a label (= timer list, order, state or displayed second) actually
			// changed — every register/unregister re-renders the Controls dock.
			let timerIds = new Set<string>();
			let lastLabels: string | null = null;

			const clearPerTimer = () => {
				for (const off of perTimerOffs) off();
				perTimerOffs = [];
			};

			const rebuild = () => {
				const timers = listTimers();
				timerIds = new Set(timers.map((s) => s.id));
				const serverNow = now();
				const toggleLabels = timers.map((s, idx) => {
					const icon = resolveTimerKind(s.timerType).icon ?? "⏱";
					const done = isDone(coreOf(s), serverNow);
					const time = formatDuration(displayMs(coreOf(s), serverNow));
					return `${s.running ? "⏸" : "▶"} ${icon} #${idx + 1} ${time}${done ? " ⏰終了" : ""}`;
				});
				const labels = timers.map((s, idx) => `${s.id}\u0000${toggleLabels[idx]}`).join("\n");
				if (labels !== lastLabels) {
					lastLabels = labels;
					registerPerTimer(timers, toggleLabels);
				}

				const needsTick = timers.some(
					(s) => s.running && !(s.timerType === "countdown" && isDone(coreOf(s), serverNow)),
				);
				if (needsTick && tick == null) tick = setInterval(rebuild, 1000);
				else if (!needsTick && tick != null) {
					clearInterval(tick);
					tick = null;
				}
			};

			const registerPerTimer = (timers: TimerShapeData[], toggleLabels: string[]) => {
				clearPerTimer();
				timers.forEach((s, idx) => {
					const n = idx + 1;
					perTimerOffs.push(
						ctx.actions.register({
							id: `timter:${s.id}:toggle`,
							requires: PERMISSIONS.pageEdit,
							group: "Timter",
							order: 10 + idx * 3,
							label: toggleLabels[idx] ?? "",
							isActive: () =>
								(ctx.store.getShape(s.id) as TimerShapeData | undefined)?.running ?? false,
							run: () => dispatchTimerShapeAction({ id: s.id, action: "toggle" }),
						}),
						ctx.actions.register({
							id: `timter:${s.id}:reset`,
							requires: PERMISSIONS.pageEdit,
							group: "Timter",
							order: 10 + idx * 3 + 1,
							label: `↺ #${n} リセット`,
							run: () => dispatchTimerShapeAction({ id: s.id, action: "reset" }),
						}),
						ctx.actions.register({
							id: `timter:${s.id}:remove`,
							requires: PERMISSIONS.pageEdit,
							group: "Timter",
							order: 10 + idx * 3 + 2,
							label: `✕ #${n} 削除`,
							run: () => ctx.store.deleteShape(s.id),
						}),
					);
				});
			};

			const touchesTimer = (event: StoreEvent): boolean => {
				switch (event.type) {
					case "shape:added":
						return event.payload.ids.some(
							(id) => ctx.store.getShape(id)?.type === TIMER_SHAPE_TYPE,
						);
					case "shape:removed":
						return event.payload.ids.some((id) => timerIds.has(id));
					case "shape:updated":
						return (
							event.payload.before.type === TIMER_SHAPE_TYPE ||
							event.payload.after.type === TIMER_SHAPE_TYPE
						);
					default:
						return false;
				}
			};
			const unsub = ctx.store.onMutation((event) => {
				if (touchesTimer(event)) rebuild();
			});
			rebuild();

			return () => {
				for (const off of globalOffs) off();
				clearPerTimer();
				if (tick != null) {
					clearInterval(tick);
					tick = null;
				}
				unsub();
				disposeShape();
			};
		},
	};
}

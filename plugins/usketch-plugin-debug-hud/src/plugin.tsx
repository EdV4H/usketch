import type { CanvasPointerEvent, EventBus, UsketchPlugin } from "@edv4h/usketch-shared";
import { DebugHud, TOGGLE_BINDING_ID, TOGGLE_KEY } from "./debug-hud.js";
import { createDockPrefsStore } from "./dock-prefs-store.js";
import { EventLogger } from "./event-logger.js";
import { FpsCounter } from "./fps-counter.js";
import { PointerTracker } from "./pointer-tracker.js";
import { createVisibilityStore } from "./visibility-store.js";

// Excluded from event log to avoid noise
const EXCLUDED_EVENTS = new Set(["canvas:pointermove"]);

const VISIBILITY_STORAGE_KEY = "usketch-debug-hud-visible";
const DOCK_PREFS_STORAGE_KEY = "usketch-debug-hud-dock";

function formatEventLabel(event: string, data: unknown): string {
	if (data == null || typeof data !== "object") return event;
	const obj = data as Record<string, unknown>;
	if ("id" in obj && typeof obj.id === "string") {
		return `${event} → ${obj.id}`;
	}
	return event;
}

export function createDebugHudPlugin(): UsketchPlugin {
	return {
		id: "debug-hud",
		name: "Debug HUD",

		setup(ctx) {
			const fpsCounter = new FpsCounter();
			const eventLogger = new EventLogger();
			const pointerTracker = new PointerTracker();
			const visibility = createVisibilityStore(VISIBILITY_STORAGE_KEY);
			const dockPrefs = createDockPrefsStore(DOCK_PREFS_STORAGE_KEY);

			// The FPS counter runs its rAF loop only while the HUD's FPS readout is
			// subscribed (i.e. while the HUD is open), so it is not started here.

			// Monkey-patch emit to capture events. Push is skipped while the HUD is hidden
			// so the drag path stays free of EventLogger work when no UI is observing it.
			const originalEmit = ctx.events.emit.bind(ctx.events);
			(ctx.events as { emit: EventBus["emit"] }).emit = <T = unknown>(event: string, data: T) => {
				if (visibility.get() && !EXCLUDED_EVENTS.has(event)) {
					const label = formatEventLabel(event, data);
					eventLogger.push({ event: label, timestamp: Date.now() });
				}
				originalEmit(event, data);
			};

			// Track pointer coordinates
			const unsubPointer = ctx.events.on<CanvasPointerEvent>("canvas:pointermove", (data) => {
				pointerTracker.update(data.worldPoint, data.screenPoint);
			});

			const toggle = () => visibility.set(!visibility.get());
			const offToggleKey = ctx.shortcuts.register(TOGGLE_KEY, toggle, {
				id: TOGGLE_BINDING_ID,
				label: "Control HUD の表示切替",
			});

			// Register the fixed layer — always renders, visibility toggled inside component
			ctx.layers.register({
				id: "debug-hud",
				order: 9999,
				fixed: true,
				render: (renderCtx) => (
					<DebugHud
						store={ctx.store}
						fpsCounter={fpsCounter}
						eventLogger={eventLogger}
						pointerTracker={pointerTracker}
						commands={ctx.commands}
						tools={ctx.tools}
						layers={ctx.layers}
						shapes={ctx.shapes}
						actions={ctx.actions}
						hud={ctx.hud}
						pluginInfo={ctx.plugins}
						events={ctx.events}
						ctx={renderCtx}
						visibility={visibility}
						dockPrefs={dockPrefs}
						keymap={ctx.keymap}
						permissions={ctx.permissions}
					/>
				),
			});

			return () => {
				fpsCounter.dispose();
				pointerTracker.dispose();
				eventLogger.dispose();
				(ctx.events as { emit: EventBus["emit"] }).emit = originalEmit;
				unsubPointer();
				offToggleKey();
				ctx.layers.unregister("debug-hud");
			};
		},
	};
}

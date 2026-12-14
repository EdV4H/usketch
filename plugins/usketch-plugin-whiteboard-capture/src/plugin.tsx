import { PERMISSIONS, type PluginContext, type UsketchPlugin } from "@edv4h/usketch-shared";
import { CapturePanel } from "./capture-panel.js";
import { createWhiteboardCaptureApi, whiteboardCaptureService } from "./capture-service.js";
import {
	type CaptureSessionDeps,
	createCaptureSession,
	isCameraSupported,
} from "./capture-session.js";
import {
	BOARD_SHAPES,
	type CaptureSettings,
	createCaptureSettingsStore,
} from "./capture-settings.js";

export const WHITEBOARD_CAPTURE_PLUGIN_ID = "usketch-plugin-whiteboard-capture";
export const CAPTURE_PANEL_ID = "whiteboard-capture:panel";

export interface WhiteboardCapturePluginOptions {
	/** Width (world px) of a new capture frame. Default 1200. */
	frameWidth?: number;
	/** Initial settings (this device only). */
	settings?: Partial<CaptureSettings>;
	/** Swap the browser camera APIs (tests, a custom camera source). */
	sessionDeps?: CaptureSessionDeps;
}

/**
 * 実物のホワイトボードをカメラで映し、書いてある線をフリーハンドの線として取り込む。
 * 線を描くにはフリーハンド（`usketch-plugin-shape-freedraw`）、枠にはフレーム
 * （`usketch-plugin-shape-frame`）のプラグインが要る。
 */
export function createWhiteboardCapturePlugin(
	options: WhiteboardCapturePluginOptions = {},
): UsketchPlugin {
	return {
		id: WHITEBOARD_CAPTURE_PLUGIN_ID,
		name: "ホワイトボード取り込み",

		setup(ctx: PluginContext) {
			const session = createCaptureSession(options.sessionDeps);
			const settings = createCaptureSettingsStore(options.settings);
			const api = createWhiteboardCaptureApi({
				store: ctx.store,
				commands: ctx.commands,
				session,
				settings,
				frameWidth: options.frameWidth,
			});
			const cleanups: (() => void)[] = [];
			cleanups.push(whiteboardCaptureService.provide(ctx.services, api));

			// Without a camera API there is nothing to show; the service stays for hosts.
			if (!options.sessionDeps && !isCameraSupported()) {
				return () => {
					for (const c of cleanups.reverse()) c();
					session.dispose();
				};
			}

			const group = "ホワイトボード取り込み";
			const live = () => session.getState().phase === "live";
			cleanups.push(
				ctx.hud.registerPanel({
					id: CAPTURE_PANEL_ID,
					title: "ホワイトボード取り込み",
					placement: "side",
					requires: PERMISSIONS.pageEdit,
					render: () => <CapturePanel api={api} />,
				}),
				ctx.actions.register({
					id: "whiteboard-capture:open",
					label: "ホワイトボードをカメラで取り込む",
					group,
					order: 0,
					requires: PERMISSIONS.pageEdit,
					run: () => {
						ctx.hud.openSidePanel?.(CAPTURE_PANEL_ID);
						if (session.getState().phase === "idle") void api.startCamera();
					},
				}),
				ctx.actions.register({
					id: "whiteboard-capture:capture-once",
					label: "今の板を取り込む",
					group,
					order: 1,
					requires: PERMISSIONS.pageEdit,
					isEnabled: () => live() && !!session.getState().corners,
					run: () => void api.captureOnce(),
				}),
				ctx.actions.register({
					id: "whiteboard-capture:stop",
					label: "カメラを止める",
					group,
					order: 2,
					isEnabled: live,
					run: () => api.stopCamera(),
				}),
				ctx.hud.registerSettings({
					id: "whiteboard-capture:settings",
					label: group,
					requires: PERMISSIONS.pageEdit,
					fields: [
						{
							name: "boardShape",
							label: "ボードの縦横比（新しい枠）",
							type: "enum",
							options: BOARD_SHAPES.map((s) => ({ value: s.value, label: s.label })),
						},
						{
							name: "inkThreshold",
							label: "線とみなす濃さ（低いほど薄い線も拾う）",
							type: "number",
							min: 0.05,
							max: 0.6,
							step: 0.01,
						},
						{
							name: "minLineLength",
							label: "これより短い線は捨てる（px）",
							type: "number",
							min: 0,
							max: 200,
							step: 1,
						},
					],
					get: (name) => settings.get()[name as keyof CaptureSettings],
					set: (name, value) => settings.set({ [name]: value } as Partial<CaptureSettings>),
					subscribe: settings.subscribe,
				}),
			);
			const offStatus = ctx.hud.registerStatus?.({
				id: "whiteboard-capture:status",
				get: () => {
					const s = session.getState();
					if (s.phase === "error") return { text: s.error ?? "カメラを開けません", tone: "danger" };
					if (s.phase !== "live") return null;
					return {
						text: s.busy ? "ホワイトボードを取り込み中…" : "カメラでホワイトボードを映しています",
						tone: "info",
						action: { label: "止める", run: () => api.stopCamera() },
					};
				},
				subscribe: session.subscribe,
			});
			if (offStatus) cleanups.push(offStatus);

			return () => {
				for (const c of cleanups.reverse()) c();
				session.dispose();
			};
		},
	};
}

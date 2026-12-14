import type {
	ActionRegistry,
	HudPanel,
	HudSettingsDescriptor,
	HudStatus,
	PluginAction,
	PluginContext,
	ServiceRegistry,
} from "@edv4h/usketch-shared";
import { describe, expect, it, vi } from "vitest";
import { getWhiteboardCaptureApi } from "../capture-service.js";
import { type CaptureSessionDeps, createCaptureSession } from "../capture-session.js";
import { CAPTURE_PANEL_ID, createWhiteboardCapturePlugin } from "../plugin.js";
import type { Quad } from "../vision/homography.js";
import { blank, cameraView, fakeCommands, fakeStore, line } from "./helpers.js";

const corners: Quad = [
	[60, 40],
	[580, 50],
	[570, 310],
	[70, 300],
];

function camera() {
	const board = blank(400, 200);
	line(board, [40, 100], [360, 100], 8, [25, 25, 30]);
	return cameraView(board, corners, 640, 360, 12);
}

function fakeDeps(overrides: Partial<CaptureSessionDeps> = {}): CaptureSessionDeps & {
	stopped: number;
} {
	const deps = {
		stopped: 0,
		getUserMedia: vi.fn(async () => {
			const track = {
				stop: () => {
					deps.stopped++;
				},
				getSettings: () => ({ deviceId: "cam-1", exposureCompensation: 0 }),
				getCapabilities: () => ({ exposureCompensation: { min: -2, max: 2, step: 0.5 } }),
				applyConstraints: vi.fn(async () => {}),
			};
			return {
				getTracks: () => [track],
				getVideoTracks: () => [track],
			} as unknown as MediaStream;
		}),
		enumerateDevices: async () =>
			[
				{ kind: "videoinput", deviceId: "cam-1", label: "" },
				{ kind: "audioinput", deviceId: "mic", label: "Mic" },
			] as MediaDeviceInfo[],
		createVideo: () =>
			({
				play: async () => {},
				pause: () => {},
				videoWidth: 640,
				videoHeight: 360,
				srcObject: null,
			}) as unknown as HTMLVideoElement,
		readFrame: () => camera(),
		// Like scanic: lands on the outer edge of the board's frame.
		detectCorners: vi.fn(async () => ({
			corners: [
				[52, 31],
				[589, 41],
				[579, 320],
				[61, 310],
			] as Quad,
			confidence: 0.9,
		})),
		...overrides,
	};
	return deps;
}

describe("capture session", () => {
	it("opens the camera and lists cameras", async () => {
		const s = createCaptureSession(fakeDeps());
		await s.start();
		const st = s.getState();
		expect(st.phase).toBe("live");
		expect(st.deviceId).toBe("cam-1");
		expect(st.devices).toEqual([{ deviceId: "cam-1", label: "カメラ 1" }]);
		expect(st.videoSize).toEqual({ width: 640, height: 360 });
	});

	it("offers the camera's exposure control and sets it", async () => {
		const s = createCaptureSession(fakeDeps());
		await s.start();
		expect(s.getState().exposure).toEqual({
			kind: "exposureCompensation",
			min: -2,
			max: 2,
			step: 0.5,
			value: 0,
		});
		await s.setExposure(-5);
		expect(s.getState().exposure?.value).toBe(-2);
		s.stop();
		expect(s.getState().exposure).toBeUndefined();
	});

	it("says why the camera did not open", async () => {
		const err = Object.assign(new Error("no"), { name: "NotAllowedError" });
		const s = createCaptureSession(
			fakeDeps({
				getUserMedia: async () => {
					throw err;
				},
			}),
		);
		await s.start();
		expect(s.getState().phase).toBe("error");
		expect(s.getState().error).toContain("許可");
	});

	it("closes a camera that finishes opening after stop()", async () => {
		let resolve: (s: MediaStream) => void = () => {};
		const deps = fakeDeps();
		const real = deps.getUserMedia;
		deps.getUserMedia = vi.fn(
			(c: MediaStreamConstraints) =>
				new Promise<MediaStream>((r) => {
					resolve = r;
					void c;
				}),
		);
		const s = createCaptureSession(deps);
		const starting = s.start();
		s.stop();
		resolve(await real({}));
		await starting;
		expect(s.getState().phase).toBe("idle");
		expect(deps.stopped).toBe(1);
	});

	it("finds the corners and pulls them in from the frame edge", async () => {
		const deps = fakeDeps();
		const s = createCaptureSession(deps);
		await s.start();
		expect(await s.detectCorners(2)).toBe(true);
		const found = s.getState().corners;
		expect(s.getState().cornersFrom).toBe("auto");
		expect(found).not.toBeNull();
		const err = (q: Quad) =>
			Math.max(...q.map((p, i) => Math.hypot(p[0] - corners[i][0], p[1] - corners[i][1])));
		expect(err(found as Quad)).toBeLessThan(6);
	});

	it("reports a board it could not find", async () => {
		const s = createCaptureSession(fakeDeps({ detectCorners: async () => null }));
		await s.start();
		expect(await s.detectCorners(2)).toBe(false);
		expect(s.getState().notice).toContain("見つかりません");
	});
});

function fakeContext() {
	const actions = new Map<string, PluginAction>();
	const panels: HudPanel[] = [];
	const settings: HudSettingsDescriptor[] = [];
	const statuses: HudStatus[] = [];
	const services = new Map<string, unknown>();
	const store = fakeStore();
	const ctx = {
		store,
		commands: fakeCommands(),
		services: {
			provide: (k: string, api: unknown) => {
				services.set(k, api);
				return () => services.delete(k);
			},
			get: (k: string) => services.get(k),
			has: (k: string) => services.has(k),
		} as unknown as ServiceRegistry,
		actions: {
			register: (a: PluginAction) => {
				actions.set(a.id, a);
				return () => actions.delete(a.id);
			},
		} as unknown as ActionRegistry,
		hud: {
			registerPanel: (p: HudPanel) => {
				panels.push(p);
				return () => panels.splice(panels.indexOf(p), 1);
			},
			registerSettings: (d: HudSettingsDescriptor) => {
				settings.push(d);
				return () => settings.splice(settings.indexOf(d), 1);
			},
			registerStatus: (st: HudStatus) => {
				statuses.push(st);
				return () => statuses.splice(statuses.indexOf(st), 1);
			},
			openSidePanel: vi.fn(),
		},
	} as unknown as PluginContext;
	return { ctx, actions, panels, settings, statuses, store };
}

describe("plugin", () => {
	it("registers its HUD parts and service, and captures end to end", async () => {
		const { ctx, actions, panels, settings, statuses, store } = fakeContext();
		const plugin = createWhiteboardCapturePlugin({ sessionDeps: fakeDeps(), frameWidth: 800 });
		const cleanup = plugin.setup(ctx) as () => void;
		expect(panels.map((p) => [p.id, p.placement])).toEqual([[CAPTURE_PANEL_ID, "side"]]);
		expect([...actions.keys()]).toEqual([
			"whiteboard-capture:open",
			"whiteboard-capture:capture-once",
			"whiteboard-capture:stop",
		]);
		expect(settings).toHaveLength(1);
		const api = getWhiteboardCaptureApi(ctx.services);
		expect(api).toBeDefined();
		if (!api) return;

		expect(statuses[0].get()).toBeNull();
		await api.startCamera();
		expect(statuses[0].get()?.text).toContain("映しています");
		expect(actions.get("whiteboard-capture:capture-once")?.isEnabled?.()).toBe(false);
		expect(await api.captureOnce()).toBeNull();

		await api.detectCorners();
		expect(actions.get("whiteboard-capture:capture-once")?.isEnabled?.()).toBe(true);
		const res = await api.captureOnce();
		expect(res?.lines).toBe(1);
		expect(store.shapes.size).toBe(2);
		expect(api.getState().lastLineCount).toBe(1);

		// Settings round-trip through the HUD descriptor.
		settings[0].set("inkThreshold", 0.3);
		expect(api.getSettings().inkThreshold).toBe(0.3);
		settings[0].set("boardShape", "nope");
		expect(settings[0].get("boardShape")).toBe("2:1");

		cleanup();
		expect(panels).toHaveLength(0);
		expect(actions.size).toBe(0);
		expect(getWhiteboardCaptureApi(ctx.services)).toBeUndefined();
	});
});

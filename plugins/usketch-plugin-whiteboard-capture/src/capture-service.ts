/**
 * ホスト向けの API（`ctx.services` / `app.services`）。HUD の操作もこれを呼ぶだけ。
 *   getWhiteboardCaptureApi(app.services)?.startCamera()
 */
import {
	type BoardStore,
	type CommandRegistry,
	defineService,
	type ServiceRegistry,
	screenCenterWorld,
} from "@edv4h/usketch-shared";
import { type CaptureBoardResult, captureBoard } from "./capture-board.js";
import type { CaptureSession, CaptureSessionState } from "./capture-session.js";
import {
	boardAspect,
	type CaptureSettings,
	type CaptureSettingsStore,
} from "./capture-settings.js";
import { findCaptureTarget, readTargetTag } from "./capture-shapes.js";
import type { Quad } from "./vision/homography.js";

export interface WhiteboardCaptureApi {
	/** Camera / corners / last capture. */
	getState(): CaptureSessionState;
	subscribe(listener: () => void): () => void;
	startCamera(deviceId?: string): Promise<void>;
	stopCamera(): void;
	/** The live camera stream (for a preview), or null. */
	getStream(): MediaStream | null;
	/** Look for the board in the camera image. Resolves whether it was found. */
	detectCorners(): Promise<boolean>;
	/** Place the board's corners by hand (camera-image pixels, TL TR BR BL). */
	setCorners(corners: Quad): void;
	/** Set the camera's exposure (see `getState().exposure`; lower it when the board is blown out). */
	setExposure(value: number): Promise<void>;
	/**
	 * Turn what is on the board now into lines inside the capture frame (made on first
	 * use), replacing the lines of the previous capture. Null when the camera or the
	 * corners are not ready.
	 */
	captureOnce(): Promise<CaptureBoardResult | null>;
	/** Write to a new frame next time instead of the current one. */
	newCaptureFrame(): void;
	getSettings(): CaptureSettings;
	setSettings(patch: Partial<CaptureSettings>): void;
}

export const whiteboardCaptureService = defineService<WhiteboardCaptureApi>(
	"usketch-plugin-whiteboard-capture",
);

export function getWhiteboardCaptureApi(
	services: ServiceRegistry,
): WhiteboardCaptureApi | undefined {
	return whiteboardCaptureService.get(services);
}

export function createWhiteboardCaptureApi(deps: {
	store: BoardStore;
	commands: CommandRegistry;
	session: CaptureSession;
	settings: CaptureSettingsStore;
	frameWidth?: number;
}): WhiteboardCaptureApi {
	const { store, commands, session, settings } = deps;

	/** Aspect of the frame we will write to (its own when it exists). */
	const currentAspect = () => {
		const id = session.getState().captureId;
		const tag = id ? readTargetTag(findCaptureTarget(store, id)) : undefined;
		return tag?.aspect ?? boardAspect(settings.get().boardShape);
	};

	return {
		getState: session.getState,
		subscribe: session.subscribe,
		startCamera: (deviceId) => session.start(deviceId),
		stopCamera: () => session.stop(),
		getStream: () => session.getStream(),
		detectCorners: () => session.detectCorners(currentAspect()),
		setCorners: (c) => session.setCorners(c),
		setExposure: (v) => session.setExposure(v),
		async captureOnce() {
			const st = session.getState();
			if (st.phase !== "live" || !st.corners || st.busy) return null;
			const frame = session.grabFrame();
			if (!frame) return null;
			session.update({ busy: true, notice: undefined });
			try {
				// Let the panel paint "busy" before the (synchronous) processing.
				await new Promise((r) => setTimeout(r, 0));
				const s = settings.get();
				const result = captureBoard(store, commands, {
					frame,
					corners: st.corners,
					captureId: st.captureId,
					aspect: boardAspect(s.boardShape),
					center: screenCenterWorld(store),
					frameWidth: deps.frameWidth,
					ink: { threshold: s.inkThreshold },
					vectorize: { minLength: s.minLineLength },
				});
				session.update({
					captureId: result.captureId,
					lastLineCount: result.lines,
					lastCaptureAt: Date.now(),
				});
				return result;
			} catch (err) {
				session.update({ notice: `取り込めませんでした（${(err as Error)?.message ?? err}）` });
				return null;
			} finally {
				session.update({ busy: false });
			}
		},
		newCaptureFrame() {
			session.update({ captureId: undefined, lastLineCount: undefined, lastCaptureAt: undefined });
		},
		getSettings: settings.get,
		setSettings: settings.set,
	};
}

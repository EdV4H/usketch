/**
 * カメラまわりの状態（module-scope の reactive store）。HUD のパネルもサービスもこれを読む。
 * 映像はこの端末の中だけで扱い、同期には載せない。
 */
import { type CornerSource, type DetectedCorners, detectBoardCorners } from "./vision/corners.js";
import type { Quad } from "./vision/homography.js";
import { type RgbaImage, refineCorners } from "./vision/pipeline.js";

export type CapturePhase = "idle" | "starting" | "live" | "error";

export interface CameraDevice {
	deviceId: string;
	label: string;
}

export interface CameraExposure {
	kind: "exposureCompensation" | "brightness";
	min: number;
	max: number;
	step: number;
	value: number;
}

/** Track capabilities / settings / constraints with the image-capture members Chrome has. */
type ExposureCapabilities = Partial<
	Record<CameraExposure["kind"], { min?: number; max?: number; step?: number }>
>;

/** Read the exposure control a camera track offers, if any. */
export function readExposure(track: MediaStreamTrack | undefined): CameraExposure | undefined {
	const caps = track?.getCapabilities?.() as ExposureCapabilities | undefined;
	const settings = track?.getSettings?.() as
		| Partial<Record<CameraExposure["kind"], number>>
		| undefined;
	if (!caps) return undefined;
	for (const kind of ["exposureCompensation", "brightness"] as const) {
		const c = caps[kind];
		if (!c || typeof c.min !== "number" || typeof c.max !== "number" || !(c.max > c.min)) continue;
		const value = settings?.[kind];
		return {
			kind,
			min: c.min,
			max: c.max,
			step: c.step && c.step > 0 ? c.step : (c.max - c.min) / 100,
			value: typeof value === "number" ? value : (c.min + c.max) / 2,
		};
	}
	return undefined;
}

export interface CaptureSessionState {
	phase: CapturePhase;
	/** Why the camera could not start (phase `"error"`). */
	error?: string;
	devices: readonly CameraDevice[];
	/** The camera in use (or asked for). */
	deviceId?: string;
	/** Size of the camera image, once it is playing. */
	videoSize?: { width: number; height: number };
	/** The board's corners in camera-image pixels (TL, TR, BR, BL), or null before found. */
	corners: Quad | null;
	/** Whether the corners came from detection or were placed by hand. */
	cornersFrom?: "auto" | "manual";
	/** A corner detection or capture is running. */
	busy: boolean;
	/** Short message about the last action (e.g. "board not found"). */
	notice?: string;
	/** The capture this camera writes to (set by the first capture). */
	captureId?: string;
	/**
	 * The camera's exposure control, when it has one: `exposureCompensation` (brighter /
	 * darker on top of auto exposure) or else `brightness`. Lower it when the board is
	 * blown out.
	 */
	exposure?: CameraExposure;
	/** Lines put on the board by the last capture. */
	lastLineCount?: number;
	lastCaptureAt?: number;
}

/** What the session needs from the browser; swapped in tests. */
export interface CaptureSessionDeps {
	getUserMedia(constraints: MediaStreamConstraints): Promise<MediaStream>;
	enumerateDevices(): Promise<MediaDeviceInfo[]>;
	createVideo(): HTMLVideoElement;
	/** Draw the video into an RGBA image. */
	readFrame(video: HTMLVideoElement): RgbaImage | null;
	detectCorners(source: CornerSource): Promise<DetectedCorners | null>;
}

function browserReadFrame(video: HTMLVideoElement): RgbaImage | null {
	const width = video.videoWidth;
	const height = video.videoHeight;
	if (!width || !height) return null;
	const canvas =
		typeof OffscreenCanvas !== "undefined"
			? new OffscreenCanvas(width, height)
			: Object.assign(document.createElement("canvas"), { width, height });
	const ctx = canvas.getContext("2d", { willReadFrequently: true }) as
		| CanvasRenderingContext2D
		| OffscreenCanvasRenderingContext2D
		| null;
	if (!ctx) return null;
	ctx.drawImage(video, 0, 0, width, height);
	const img = ctx.getImageData(0, 0, width, height);
	return { width, height, data: img.data };
}

export function browserCaptureDeps(): CaptureSessionDeps {
	return {
		getUserMedia: (c) => navigator.mediaDevices.getUserMedia(c),
		enumerateDevices: () => navigator.mediaDevices.enumerateDevices(),
		createVideo: () => {
			const v = document.createElement("video");
			v.muted = true;
			v.playsInline = true;
			return v;
		},
		readFrame: browserReadFrame,
		detectCorners: detectBoardCorners,
	};
}

/** Whether this browser can open a camera at all. */
export function isCameraSupported(): boolean {
	return typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia;
}

export interface CaptureSession {
	getState(): CaptureSessionState;
	subscribe(listener: () => void): () => void;
	/** Open the camera (the back camera on phones unless `deviceId` is given). */
	start(deviceId?: string): Promise<void>;
	stop(): void;
	/** The live camera stream, for a preview. */
	getStream(): MediaStream | null;
	/** The current camera image, or null when the camera is not playing. */
	grabFrame(): RgbaImage | null;
	/** Look for the board in the current image. `aspect` = board width / height. */
	detectCorners(aspect: number): Promise<boolean>;
	/** Place the corners by hand (camera-image pixels, TL TR BR BL). */
	setCorners(corners: Quad): void;
	/** Set the camera's exposure control ({@link CaptureSessionState.exposure}). */
	setExposure(value: number): Promise<void>;
	/** Internal bookkeeping for captures. */
	update(patch: Partial<CaptureSessionState>): void;
	dispose(): void;
}

const INITIAL: CaptureSessionState = { phase: "idle", devices: [], corners: null, busy: false };

export function createCaptureSession(
	deps: CaptureSessionDeps = browserCaptureDeps(),
): CaptureSession {
	let state: CaptureSessionState = INITIAL;
	const listeners = new Set<() => void>();
	let stream: MediaStream | null = null;
	let video: HTMLVideoElement | null = null;
	/** Bumped by stop(); a start() that finishes after a stop() closes its own stream. */
	let generation = 0;

	const set = (patch: Partial<CaptureSessionState>) => {
		state = { ...state, ...patch };
		for (const l of listeners) l();
	};

	const releaseStream = () => {
		for (const t of stream?.getTracks() ?? []) t.stop();
		stream = null;
		if (video) {
			video.pause();
			video.srcObject = null;
		}
		video = null;
	};

	const refreshDevices = async () => {
		try {
			const all = await deps.enumerateDevices();
			const devices = all
				.filter((d) => d.kind === "videoinput")
				.map((d, i) => ({ deviceId: d.deviceId, label: d.label || `カメラ ${i + 1}` }));
			set({ devices });
		} catch {
			// Listing cameras is a nicety; the open camera still works.
		}
	};

	return {
		getState: () => state,
		subscribe(listener) {
			listeners.add(listener);
			return () => listeners.delete(listener);
		},
		async start(deviceId) {
			releaseStream();
			const gen = ++generation;
			set({ phase: "starting", error: undefined, deviceId, notice: undefined });
			try {
				const s = await deps.getUserMedia({
					audio: false,
					video: {
						...(deviceId ? { deviceId: { exact: deviceId } } : { facingMode: "environment" }),
						width: { ideal: 1920 },
						height: { ideal: 1080 },
					},
				});
				if (gen !== generation) {
					for (const t of s.getTracks()) t.stop();
					return;
				}
				stream = s;
				const v = deps.createVideo();
				v.srcObject = s;
				video = v;
				await v.play();
				if (gen !== generation) return;
				const track = s.getVideoTracks()[0];
				const actual = track?.getSettings().deviceId ?? deviceId;
				set({
					phase: "live",
					deviceId: actual,
					exposure: readExposure(track),
					videoSize: v.videoWidth ? { width: v.videoWidth, height: v.videoHeight } : undefined,
				});
				await refreshDevices();
			} catch (err) {
				if (gen !== generation) return;
				releaseStream();
				const name = (err as { name?: string })?.name;
				const error =
					name === "NotAllowedError"
						? "カメラの使用が許可されていません"
						: name === "NotFoundError" || name === "OverconstrainedError"
							? "カメラが見つかりません"
							: `カメラを開けませんでした（${(err as Error)?.message ?? err}）`;
				set({ phase: "error", error });
			}
		},
		stop() {
			generation++;
			releaseStream();
			set({ phase: "idle", busy: false, videoSize: undefined, exposure: undefined });
		},
		getStream: () => stream,
		grabFrame() {
			if (!video || state.phase !== "live") return null;
			const frame = deps.readFrame(video);
			if (
				frame &&
				(state.videoSize?.width !== frame.width || state.videoSize?.height !== frame.height)
			) {
				set({ videoSize: { width: frame.width, height: frame.height } });
			}
			return frame;
		},
		async detectCorners(aspect) {
			if (!video || state.phase !== "live" || state.busy) return false;
			set({ busy: true, notice: undefined });
			try {
				const frame = deps.readFrame(video);
				if (!frame) {
					set({ notice: "カメラの映像がまだありません" });
					return false;
				}
				const source: CornerSource =
					typeof ImageData !== "undefined"
						? new ImageData(new Uint8ClampedArray(frame.data), frame.width, frame.height)
						: (frame as unknown as CornerSource);
				const found = await deps.detectCorners(source);
				if (!found) {
					set({ notice: "ホワイトボードが見つかりませんでした。角を手で合わせてください" });
					return false;
				}
				const corners = refineCorners(frame, found.corners, aspect);
				set({
					corners,
					cornersFrom: "auto",
					videoSize: { width: frame.width, height: frame.height },
				});
				return true;
			} catch (err) {
				set({ notice: `四隅を探せませんでした（${(err as Error)?.message ?? err}）` });
				return false;
			} finally {
				set({ busy: false });
			}
		},
		setCorners(corners) {
			set({ corners, cornersFrom: "manual" });
		},
		async setExposure(value) {
			const track = stream?.getVideoTracks()[0];
			const exposure = state.exposure;
			if (!track || !exposure) return;
			const v = Math.min(exposure.max, Math.max(exposure.min, value));
			try {
				await track.applyConstraints({
					advanced: [{ [exposure.kind]: v } as MediaTrackConstraintSet],
				});
				set({ exposure: { ...exposure, value: v } });
			} catch (err) {
				set({ notice: `露出を変えられませんでした（${(err as Error)?.message ?? err}）` });
			}
		},
		update: set,
		dispose() {
			generation++;
			releaseStream();
			listeners.clear();
		},
	};
}

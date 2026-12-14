/** 取り込みの設定（この端末だけ）。HUD の設定とサービスの両方から読み書きする。 */
import { DEFAULT_INK_THRESHOLD } from "./vision/ink.js";

/** Board shapes to pick from (width : height). */
export const BOARD_SHAPES = [
	{ value: "2:1", label: "2:1（180×90 など）", aspect: 2 },
	{ value: "3:2", label: "3:2（180×120・90×60）", aspect: 1.5 },
	{ value: "4:3", label: "4:3（120×90）", aspect: 4 / 3 },
	{ value: "a", label: "A 判の横（√2:1）", aspect: Math.SQRT2 },
	{ value: "1:1", label: "正方形", aspect: 1 },
] as const;

export type BoardShape = (typeof BOARD_SHAPES)[number]["value"];

export function boardAspect(shape: BoardShape): number {
	return BOARD_SHAPES.find((s) => s.value === shape)?.aspect ?? 2;
}

export function isBoardShape(v: unknown): v is BoardShape {
	return BOARD_SHAPES.some((s) => s.value === v);
}

export interface CaptureSettings {
	/** Shape of the physical board, used when making a new capture frame. */
	boardShape: BoardShape;
	/** {@link ExtractInkOptions.threshold}: lower picks up fainter lines (and more noise). */
	inkThreshold: number;
	/** Lines shorter than this (board-image px) are dropped. */
	minLineLength: number;
}

export const DEFAULT_CAPTURE_SETTINGS: CaptureSettings = {
	boardShape: "2:1",
	inkThreshold: DEFAULT_INK_THRESHOLD,
	minLineLength: 8,
};

export interface CaptureSettingsStore {
	get(): CaptureSettings;
	set(patch: Partial<CaptureSettings>): void;
	subscribe(listener: () => void): () => void;
}

export function createCaptureSettingsStore(
	initial: Partial<CaptureSettings> = {},
): CaptureSettingsStore {
	let value: CaptureSettings = { ...DEFAULT_CAPTURE_SETTINGS, ...initial };
	const listeners = new Set<() => void>();
	return {
		get: () => value,
		set(patch) {
			const next = { ...value };
			if (patch.boardShape !== undefined && isBoardShape(patch.boardShape))
				next.boardShape = patch.boardShape;
			if (typeof patch.inkThreshold === "number" && Number.isFinite(patch.inkThreshold))
				next.inkThreshold = Math.min(0.6, Math.max(0.05, patch.inkThreshold));
			if (typeof patch.minLineLength === "number" && Number.isFinite(patch.minLineLength))
				next.minLineLength = Math.min(200, Math.max(0, Math.round(patch.minLineLength)));
			value = next;
			for (const l of listeners) l();
		},
		subscribe(listener) {
			listeners.add(listener);
			return () => listeners.delete(listener);
		},
	};
}

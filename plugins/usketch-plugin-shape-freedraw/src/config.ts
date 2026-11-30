import { z } from "zod";
import { DEFAULT_PEN, DEFAULT_SIZES, PRESET_COLORS } from "./pen-meta.js";

/** 消しゴム・筆圧感度の範囲（設計書 §11,§12）。 */
export const ERASER_RANGE = { min: 10, max: 100, step: 1 } as const;
export const BRUSH_DYNAMICS_RANGE = { min: 10, max: 100, step: 5 } as const;

/** 設計書の主要定数（§12）。 */
export const TUNING = {
	/** 点の間引き距離（screen px）。これ未満の move は破棄。 */
	minSampleDist: 0.8,
	/** 太さ平滑化係数（前フレームへ向けた lerp）。 */
	widthSmoothing: 0.4,
	/** 始点の初期筆圧（書き始めの入り）。 */
	startPressure: 0.45,
	/** 確定時の RDP 間引き許容誤差（world px、0 で無効）。 */
	simplifyTolerance: 0.6,
	/** 線の端を近くの線へつなぐ距離（screen px）。これに線の太さの半分を足す。 */
	endpointSnapDist: 12,
	/** 端のはみ出しを切る長さ（screen px、`crossingJoin: "trim"`）。これに線の太さの半分を足す。 */
	overshootTrimDist: 24,
} as const;

// 組み込みの 4 種は必須。外から足したペンの太さも id をキーにして持てる。
const SizesSchema = z
	.object({
		ballpoint: z.number().positive(),
		felt: z.number().positive(),
		brush: z.number().positive(),
		highlighter: z.number().positive(),
	})
	.catchall(z.number().positive());

/** プラグイン設定（JSON 可、Zod 検証）。実行時の可変状態は settings-store が持つ。 */
export const FreedrawConfigSchema = z.object({
	/** 既定ペン（組み込みのペンか、外から足したペンの id）。 */
	defaultPen: z.string().default(DEFAULT_PEN),
	/** 既定色。 */
	defaultColor: z.string().default(PRESET_COLORS[0]),
	/** ペンごとの既定太さ。 */
	defaultSizes: SizesSchema.default(DEFAULT_SIZES),
	/** 消しゴムの既定サイズ。 */
	defaultEraserSize: z.number().min(ERASER_RANGE.min).max(ERASER_RANGE.max).default(30),
	/** 筆圧の効き（10〜100、既定60）。 */
	brushDynamics: z.number().min(BRUSH_DYNAMICS_RANGE.min).max(BRUSH_DYNAMICS_RANGE.max).default(60),
	/**
	 * 当たり判定モード。`"stroke"` はストローク実体のみ（既定）、`"bounds"` は外接矩形全体。
	 * 実行時は `freedraw:set-hit-test` イベントで切り替えられる。
	 */
	hitTest: z.enum(["stroke", "bounds"]).default("stroke"),
	/**
	 * 手を離したとき、線の端が同じペンの近くの線に入っていたら、その線のいちばん近い点まで
	 * 伸ばしてつなぐ。実行時は `freedraw:set-endpoint-snap` イベントで切り替えられる。
	 * Ctrl / ⌘ を押しながら離すと、その線だけ逆になる。
	 */
	endpointSnap: z.boolean().default(false),
	/**
	 * 手を離したとき、線の途中が同じペンの線と交わっていたらどうするか（既定 `"off"`）。
	 * `"record"` は交わった位置を両方の線の `crossings` に残す（線は別々のまま）、`"trim"` は
	 * 端が相手の線を少し越えていたら、はみ出しを切って交点でつなぐ（`joins`）、`"group"` は
	 * 交わった線（端でつないだ線も）と 1 つのグループにまとめる（グループのプラグインが要る）。
	 * 実行時は `freedraw:set-crossing-join` `{mode}` で切り替えられる。Ctrl / ⌘ を押しながら
	 * 離すと、その線は何もつながない。
	 */
	crossingJoin: z.enum(["off", "record", "trim", "group"]).default("off"),
	/** ペン先カーソル表示。 */
	cursorPreview: z.boolean().default(true),
	/** 設定の localStorage 永続化を行うか。 */
	persistSettings: z.boolean().default(true),
});

export type FreedrawConfig = z.infer<typeof FreedrawConfigSchema>;
export type FreedrawConfigInput = z.input<typeof FreedrawConfigSchema>;

export function parseFreedrawConfig(input?: FreedrawConfigInput): FreedrawConfig {
	return FreedrawConfigSchema.parse(input ?? {});
}

/** localStorage キー。 */
export const STORAGE_KEY = "usketch-plugin-freedraw-v1";

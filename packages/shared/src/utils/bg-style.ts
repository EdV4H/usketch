/**
 * The look of a background pattern that the host can change (`bg:set-style`, or the
 * plugin's `style` option). Each field is optional: a missing or invalid one falls back
 * to the plugin's default.
 */
export interface BgStyle {
	/** Any CSS / SVG paint color (e.g. `"#ffffff"`, `"rgb(255 255 255)"`). */
	color?: string;
	/** 0–1. Clamped into that range. */
	opacity?: number;
}

export interface ResolvedBgStyle {
	color: string;
	opacity: number;
}

/** Fill `next`'s missing / invalid fields from `fallback`. */
export function resolveBgStyle(
	next: BgStyle | null | undefined,
	fallback: ResolvedBgStyle,
): ResolvedBgStyle {
	const color =
		typeof next?.color === "string" && next.color.trim() !== "" ? next.color : fallback.color;
	const opacity =
		typeof next?.opacity === "number" && Number.isFinite(next.opacity)
			? Math.min(1, Math.max(0, next.opacity))
			: fallback.opacity;
	return { color, opacity };
}

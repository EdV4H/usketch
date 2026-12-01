import { cssColorToRgba } from "./color.js";

/**
 * The look of a background pattern (bg-grid lines, bg-dots dots): a plugin's default
 * set through its `style` option. A missing or invalid field falls back to the
 * built-in look.
 */
export interface BgStyle {
	/** `#rgb` / `#rrggbb` / `#rrggbbaa` / `rgb()` / `rgba()`. Anything else is ignored. */
	color?: string;
	/** 0–1. Clamped into that range. */
	opacity?: number;
}

/**
 * A change to a background pattern's look at runtime (the `bg:set-style` event, or a
 * plugin's service `setStyle`). Per field: a value sets it (an invalid one is ignored),
 * `null` puts it back to the plugin's default, and leaving it out keeps the current one.
 */
export interface BgStylePatch {
	color?: string | null;
	opacity?: number | null;
	/**
	 * Which pattern the change is for (`"grid"`, `"dots"`, …). Left out, every pattern
	 * plugin applies it. Lets a host color the grid and the dots differently.
	 */
	target?: string;
}

export interface ResolvedBgStyle {
	color: string;
	opacity: number;
}

/** Whether `color` is a paint color a background pattern accepts. */
export function isBgColor(color: unknown): color is string {
	if (typeof color !== "string") return false;
	const rgba = cssColorToRgba(color.trim());
	return rgba?.every(Number.isFinite) === true;
}

function validOpacity(opacity: unknown): opacity is number {
	return typeof opacity === "number" && Number.isFinite(opacity);
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Fill `style`'s missing / invalid fields from `fallback`. */
export function resolveBgStyle(
	style: BgStyle | null | undefined,
	fallback: ResolvedBgStyle,
): ResolvedBgStyle {
	return {
		color: isBgColor(style?.color) ? style.color.trim() : fallback.color,
		opacity: validOpacity(style?.opacity) ? clamp01(style.opacity) : fallback.opacity,
	};
}

/**
 * Apply a {@link BgStylePatch} to `current` (`null` fields go back to `defaults`;
 * missing or invalid fields keep `current`). Ignores `patch.target` — the caller
 * decides whether the patch is for it (see {@link bgStylePatchTargets}).
 */
export function mergeBgStyle(
	current: ResolvedBgStyle,
	patch: BgStylePatch | null | undefined,
	defaults: ResolvedBgStyle,
): ResolvedBgStyle {
	if (!patch) return current;
	const color =
		patch.color === null
			? defaults.color
			: isBgColor(patch.color)
				? patch.color.trim()
				: current.color;
	const opacity =
		patch.opacity === null
			? defaults.opacity
			: validOpacity(patch.opacity)
				? clamp01(patch.opacity)
				: current.opacity;
	return { color, opacity };
}

/** Whether `patch` is meant for the pattern named `target` (no target = every pattern). */
export function bgStylePatchTargets(
	patch: BgStylePatch | null | undefined,
	target: string,
): boolean {
	return patch?.target === undefined || patch.target === target;
}

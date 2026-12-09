// Ready-made effects. A preset turns (duration, direction) into keyframe tracks.
import type { AnimationClip, ClipKind } from "./types.js";

export type SlideDirection = "up" | "down" | "left" | "right";

export interface AnimationPreset {
	id: string;
	label: string;
	kind: Exclude<ClipKind, "custom">;
	/** Default length, ms. */
	duration: number;
	/** Whether the HUD offers a direction for it. */
	directional?: boolean;
	tracks(opts: { duration: number; direction: SlideDirection }): AnimationClip["tracks"];
}

/** How far the slide presets travel (world units). */
export const SLIDE_DISTANCE = 120;

/** Offset a shape starts at (entrance) / ends at (exit) when coming from `dir`. */
function offset(dir: SlideDirection, d = SLIDE_DISTANCE): { dx: number; dy: number } {
	switch (dir) {
		case "up":
			return { dx: 0, dy: -d };
		case "down":
			return { dx: 0, dy: d };
		case "left":
			return { dx: -d, dy: 0 };
		default:
			return { dx: d, dy: 0 };
	}
}

export const BUILTIN_PRESETS: readonly AnimationPreset[] = [
	{
		id: "fade-in",
		label: "フェードイン",
		kind: "entrance",
		duration: 500,
		tracks: ({ duration }) => ({
			opacity: [
				{ t: 0, v: 0, ease: "ease-out" },
				{ t: duration, v: 1 },
			],
		}),
	},
	{
		id: "slide-in",
		label: "スライドイン",
		kind: "entrance",
		duration: 500,
		directional: true,
		tracks: ({ duration, direction }) => {
			const o = offset(direction);
			return {
				dx: [
					{ t: 0, v: o.dx, ease: "ease-out" },
					{ t: duration, v: 0 },
				],
				dy: [
					{ t: 0, v: o.dy, ease: "ease-out" },
					{ t: duration, v: 0 },
				],
				opacity: [
					{ t: 0, v: 0, ease: "ease-out" },
					{ t: duration * 0.6, v: 1 },
				],
			};
		},
	},
	{
		id: "pop-in",
		label: "ポップ",
		kind: "entrance",
		duration: 450,
		tracks: ({ duration }) => ({
			scale: [
				{ t: 0, v: 0.3, ease: "back-out" },
				{ t: duration, v: 1 },
			],
			opacity: [
				{ t: 0, v: 0, ease: "ease-out" },
				{ t: duration * 0.5, v: 1 },
			],
		}),
	},
	{
		id: "pulse",
		label: "パルス",
		kind: "emphasis",
		duration: 600,
		tracks: ({ duration }) => ({
			scale: [
				{ t: 0, v: 1, ease: "ease-out" },
				{ t: duration * 0.4, v: 1.15, ease: "ease-in-out" },
				{ t: duration, v: 1 },
			],
		}),
	},
	{
		id: "shake",
		label: "揺れ",
		kind: "emphasis",
		duration: 600,
		tracks: ({ duration }) => ({
			dx: [
				{ t: 0, v: 0, ease: "ease-in-out" },
				{ t: duration * 0.2, v: -12, ease: "ease-in-out" },
				{ t: duration * 0.4, v: 12, ease: "ease-in-out" },
				{ t: duration * 0.6, v: -8, ease: "ease-in-out" },
				{ t: duration * 0.8, v: 6, ease: "ease-in-out" },
				{ t: duration, v: 0 },
			],
		}),
	},
	{
		id: "spin",
		label: "回転",
		kind: "emphasis",
		duration: 800,
		tracks: ({ duration }) => ({
			rotate: [
				{ t: 0, v: 0, ease: "ease-in-out" },
				{ t: duration, v: 360 },
			],
		}),
	},
	{
		id: "fade-out",
		label: "フェードアウト",
		kind: "exit",
		duration: 400,
		tracks: ({ duration }) => ({
			opacity: [
				{ t: 0, v: 1, ease: "ease-in" },
				{ t: duration, v: 0 },
			],
		}),
	},
	{
		id: "slide-out",
		label: "スライドアウト",
		kind: "exit",
		duration: 400,
		directional: true,
		tracks: ({ duration, direction }) => {
			const o = offset(direction);
			return {
				dx: [
					{ t: 0, v: 0, ease: "ease-in" },
					{ t: duration, v: o.dx },
				],
				dy: [
					{ t: 0, v: 0, ease: "ease-in" },
					{ t: duration, v: o.dy },
				],
				opacity: [
					{ t: duration * 0.4, v: 1, ease: "ease-in" },
					{ t: duration, v: 0 },
				],
			};
		},
	},
	{
		id: "pop-out",
		label: "縮んで消える",
		kind: "exit",
		duration: 350,
		tracks: ({ duration }) => ({
			scale: [
				{ t: 0, v: 1, ease: "ease-in" },
				{ t: duration, v: 0.3 },
			],
			opacity: [
				{ t: duration * 0.5, v: 1, ease: "ease-in" },
				{ t: duration, v: 0 },
			],
		}),
	},
];

export const DIRECTIONS: readonly { value: SlideDirection; label: string }[] = [
	{ value: "down", label: "下から（下へ）" },
	{ value: "up", label: "上から（上へ）" },
	{ value: "left", label: "左から（左へ）" },
	{ value: "right", label: "右から（右へ）" },
];

/** Presets by id; later registrations replace earlier ones. */
export class PresetRegistry {
	private readonly presets = new Map<string, AnimationPreset>();
	private readonly listeners = new Set<() => void>();

	constructor(initial: readonly AnimationPreset[] = BUILTIN_PRESETS) {
		for (const p of initial) this.presets.set(p.id, p);
	}

	get(id: string): AnimationPreset | undefined {
		return this.presets.get(id);
	}

	list(): AnimationPreset[] {
		return [...this.presets.values()];
	}

	register(preset: AnimationPreset): () => void {
		const prev = this.presets.get(preset.id);
		this.presets.set(preset.id, preset);
		this.emit();
		return () => {
			if (this.presets.get(preset.id) !== preset) return;
			if (prev) this.presets.set(preset.id, prev);
			else this.presets.delete(preset.id);
			this.emit();
		};
	}

	subscribe(listener: () => void): () => void {
		this.listeners.add(listener);
		return () => {
			this.listeners.delete(listener);
		};
	}

	private emit(): void {
		for (const l of this.listeners) l();
	}
}

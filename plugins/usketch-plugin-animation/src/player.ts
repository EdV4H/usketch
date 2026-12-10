// Plays a slide's steps: each frame it turns the play position into render-only
// overrides (`ctx.renderOverrides`), so nothing is written to the board. It runs a
// requestAnimationFrame loop only while something moves.
import type {
	BoardStore,
	RenderOverrideRegistry,
	ShapeData,
	ShapeRenderOverride,
} from "@edv4h/usketch-shared";
import { toRenderOverrides, valuesAt } from "./overrides.js";
import { isCamera } from "./page-model.js";
import {
	buildSceneTimeline,
	defaultIsSlide,
	type IsSlide,
	PAGE_SCENE_ID,
	type SlideTimeline,
} from "./timeline.js";

/** present: driven by the presentation; preview: a slide played on this screen; scrub: held at a moment (timeline). */
export type PlayerMode = "present" | "preview" | "scrub";

export interface PlayerState {
	mode: PlayerMode;
	slideId: string;
	step: number;
	/** Whether the step is moving right now. */
	playing: boolean;
	/** Steps the slide has (from its animations). */
	stepCount: number;
}

export interface PlayerOptions {
	store: BoardStore;
	overrides?: RenderOverrideRegistry;
	isSlide?: IsSlide;
	/** Source name on the override registry. */
	source?: string;
	/** Pause between steps in a preview (ms). */
	previewGap?: number;
	now?: () => number;
	raf?: (cb: () => void) => number;
	cancelRaf?: (id: number) => void;
	reducedMotion?: () => boolean;
}

function defaultReducedMotion(): boolean {
	return (
		typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches
	);
}

export class AnimationPlayer {
	private state: (PlayerState & { startedAt: number; held: number }) | null = null;
	private rafId: number | null = null;
	private previewTimer: ReturnType<typeof setTimeout> | null = null;
	private readonly listeners = new Set<() => void>();
	private readonly store: BoardStore;
	private readonly overrides?: RenderOverrideRegistry;
	private readonly isSlide: IsSlide;
	private readonly source: string;
	private readonly previewGap: number;
	private readonly now: () => number;
	private readonly raf: ((cb: () => void) => number) | null;
	private readonly cancelRaf: (id: number) => void;
	private readonly reducedMotion: () => boolean;
	/** Timelines by slide, valid while the shapes map is the same object. */
	private cache: {
		shapes: ReadonlyMap<string, ShapeData>;
		bySlide: Map<string, SlideTimeline>;
	} | null = null;
	private snapshot: PlayerState | null = null;
	private readonly unsubscribeStore: () => void;

	constructor(opts: PlayerOptions) {
		this.store = opts.store;
		this.overrides = opts.overrides;
		this.isSlide = opts.isSlide ?? defaultIsSlide;
		this.source = opts.source ?? "animation";
		this.previewGap = opts.previewGap ?? 500;
		this.now =
			opts.now ?? (() => (typeof performance !== "undefined" ? performance.now() : Date.now()));
		this.raf =
			opts.raf ??
			(typeof requestAnimationFrame !== "undefined" ? (cb) => requestAnimationFrame(cb) : null);
		this.cancelRaf =
			opts.cancelRaf ??
			((id) => {
				if (typeof cancelAnimationFrame !== "undefined") cancelAnimationFrame(id);
			});
		this.reducedMotion = opts.reducedMotion ?? defaultReducedMotion;
		// Someone edits the board while it's shown: redraw the current position.
		this.unsubscribeStore = this.store.subscribe(() => {
			if (this.state && !this.state.playing && this.cache?.shapes !== this.store.getShapes()) {
				this.render(this.state.held);
			}
		});
	}

	/** A scene's timeline — a slide's id or PAGE_SCENE_ID (cached while the shapes don't change). */
	timeline(slideId: string): SlideTimeline | null {
		const shapes = this.store.getShapes();
		if (this.cache?.shapes !== shapes) this.cache = { shapes, bySlide: new Map() };
		const cached = this.cache.bySlide.get(slideId);
		if (cached) return cached;
		if (slideId !== PAGE_SCENE_ID && !shapes.has(slideId)) return null;
		const tl = buildSceneTimeline(shapes, slideId, this.isSlide);
		this.cache.bySlide.set(slideId, tl);
		return tl;
	}

	getState(): PlayerState | null {
		return this.snapshot;
	}

	subscribe(listener: () => void): () => void {
		this.listeners.add(listener);
		return () => {
			this.listeners.delete(listener);
		};
	}

	/** Show `step` of `slide` (presentation): play it when `animate`, else jump to its end. */
	showStep(slideId: string, step: number, opts: { animate: boolean; mode?: PlayerMode }): void {
		this.clearPreviewTimer();
		const tl = this.timeline(slideId);
		if (!tl) {
			this.reset();
			return;
		}
		const clamped = Math.max(0, Math.min(step, tl.stepCount));
		const animate = opts.animate && !this.reducedMotion() && !!this.raf;
		this.state = {
			mode: opts.mode ?? "present",
			slideId,
			step: clamped,
			playing: animate,
			stepCount: tl.stepCount,
			startedAt: this.now(),
			held: Number.POSITIVE_INFINITY,
		};
		if (animate) this.loop();
		else {
			this.stopLoop();
			this.render(Number.POSITIVE_INFINITY);
		}
		this.emit();
	}

	/** Hold `slide` at `elapsed` ms into `step`, without playing (scrubbing a timeline). */
	showAt(slideId: string, step: number, elapsed: number, mode: PlayerMode = "scrub"): void {
		this.clearPreviewTimer();
		this.stopLoop();
		const tl = this.timeline(slideId);
		if (!tl) {
			this.reset();
			return;
		}
		this.state = {
			mode,
			slideId,
			step: Math.max(0, Math.min(step, tl.stepCount)),
			playing: false,
			stepCount: tl.stepCount,
			startedAt: this.now(),
			held: Math.max(0, elapsed),
		};
		this.render(this.state.held);
		this.emit();
	}

	/** Play the slide's steps one after another on this screen only, then show the board again. */
	preview(slideId: string): void {
		const tl = this.timeline(slideId);
		if (!tl) return;
		this.showStep(slideId, 0, { animate: true, mode: "preview" });
	}

	/** Stop and draw the board as it is. */
	reset(): void {
		this.clearPreviewTimer();
		this.stopLoop();
		this.state = null;
		this.overrides?.set(this.source, null);
		this.emit();
	}

	destroy(): void {
		this.reset();
		this.unsubscribeStore();
		this.listeners.clear();
	}

	private loop(): void {
		if (this.rafId !== null || !this.raf) return;
		const tick = () => {
			this.rafId = null;
			const s = this.state;
			if (!s?.playing) return;
			const elapsed = this.now() - s.startedAt;
			const tl = this.timeline(s.slideId);
			const duration = tl?.stepDurations[s.step] ?? 0;
			if (elapsed >= duration) {
				s.playing = false;
				this.render(Number.POSITIVE_INFINITY);
				this.emit();
				this.onStepEnd();
				return;
			}
			this.render(elapsed);
			this.rafId = this.raf?.(tick) ?? null;
		};
		this.rafId = this.raf(tick);
	}

	private onStepEnd(): void {
		const s = this.state;
		if (s?.mode !== "preview") return;
		this.previewTimer = setTimeout(() => {
			this.previewTimer = null;
			const cur = this.state;
			if (cur?.mode !== "preview" || cur.slideId !== s.slideId) return;
			if (cur.step < cur.stepCount) {
				this.showStep(cur.slideId, cur.step + 1, { animate: true, mode: "preview" });
			} else {
				this.reset();
			}
		}, this.previewGap);
	}

	private stopLoop(): void {
		if (this.rafId !== null) this.cancelRaf(this.rafId);
		this.rafId = null;
	}

	private clearPreviewTimer(): void {
		if (this.previewTimer !== null) clearTimeout(this.previewTimer);
		this.previewTimer = null;
	}

	/** Overrides for the current step at `elapsed` ms into it. */
	private render(elapsed: number): void {
		const s = this.state;
		if (!s) return;
		const tl = this.timeline(s.slideId);
		const shapes = this.store.getShapes();
		const overrides: Map<string, ShapeRenderOverride> = tl
			? toRenderOverrides(shapes, valuesAt(tl, { step: s.step, elapsed }))
			: new Map();
		// Cameras only say where the view goes; they aren't part of the picture.
		for (const shape of shapes.values()) {
			if (isCamera(shape)) overrides.set(shape.id, { hidden: true });
		}
		this.overrides?.set(this.source, overrides.size > 0 ? overrides : null);
	}

	private emit(): void {
		const s = this.state;
		const prev = this.snapshot;
		if (
			s &&
			prev &&
			prev.mode === s.mode &&
			prev.slideId === s.slideId &&
			prev.step === s.step &&
			prev.playing === s.playing &&
			prev.stepCount === s.stepCount
		) {
			return;
		}
		if (!s && !prev) return;
		this.snapshot = s
			? {
					mode: s.mode,
					slideId: s.slideId,
					step: s.step,
					playing: s.playing,
					stepCount: s.stepCount,
				}
			: null;
		for (const l of this.listeners) l();
	}
}

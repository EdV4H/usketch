// Plays and scrubs the whole presentation's timeline (see deck-timeline.ts) on this
// screen while editing: moves the camera to each slide and holds the slide's
// animations at the play head through the AnimationPlayer. Nothing is stored.
import type { BoardStore, ShapeData } from "@edv4h/usketch-shared";
import {
	buildDeckTimeline,
	clickBetween,
	type DeckTimeline,
	deckPositionAt,
	deckSlides,
} from "./deck-timeline.js";
import { isCamera } from "./page-model.js";
import type { AnimationPlayer } from "./player.js";
import { defaultIsSlide, type IsSlide, PAGE_SCENE_ID } from "./timeline.js";

export interface DeckTransportState {
	/** Play head on the deck's axis (ms). */
	time: number;
	playing: boolean;
	/** Stopped at a ▼ (a click step), waiting for ▶. */
	waiting: boolean;
	/** Whether playing stops at each ▼. */
	stopAtClicks: boolean;
	/** Whether the board is being shown at the play head (false = the board as it is). */
	active: boolean;
}

export interface DeckTransportOptions {
	store: BoardStore;
	player: AnimationPlayer;
	isSlide?: IsSlide;
	now?: () => number;
	raf?: (cb: () => void) => number;
	cancelRaf?: (id: number) => void;
	viewportSize?: () => { width: number; height: number };
	/** Move the camera to a slide (default: `store.fitToBounds`). */
	fit?: (slide: ShapeData) => void;
}

export class DeckTransport {
	private state: DeckTransportState = {
		time: 0,
		playing: false,
		waiting: false,
		stopAtClicks: true,
		active: false,
	};
	private readonly listeners = new Set<() => void>();
	private rafId: number | null = null;
	private lastTick = 0;
	private fittedSlide: string | null = null;
	private cache: { shapes: ReadonlyMap<string, ShapeData>; deck: DeckTimeline } | null = null;
	private readonly store: BoardStore;
	private readonly player: AnimationPlayer;
	private readonly isSlide: IsSlide;
	private readonly now: () => number;
	private readonly raf: ((cb: () => void) => number) | null;
	private readonly cancelRaf: (id: number) => void;
	private readonly fit: (slide: ShapeData) => void;
	private readonly unsubscribePlayer: () => void;

	constructor(opts: DeckTransportOptions) {
		this.store = opts.store;
		this.player = opts.player;
		this.isSlide = opts.isSlide ?? defaultIsSlide;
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
		const viewportSize =
			opts.viewportSize ??
			(() => ({
				width: typeof window !== "undefined" ? window.innerWidth : 1280,
				height: typeof window !== "undefined" ? window.innerHeight : 800,
			}));
		this.fit =
			opts.fit ??
			((slide) =>
				this.store.fitToBounds(
					{ x: slide.x, y: slide.y, width: slide.width, height: slide.height },
					viewportSize(),
					// A camera is exactly what the screen shows.
					isCamera(slide) ? 0 : 48,
				));
		// Someone else took the player over (presentation, slide preview): let go.
		this.unsubscribePlayer = this.player.subscribe(() => {
			const p = this.player.getState();
			if (this.state.active && p?.mode !== "scrub") {
				this.stopLoop();
				this.update({ active: false, playing: false, waiting: false });
			}
		});
	}

	deck(): DeckTimeline {
		const shapes = this.store.getShapes();
		if (this.cache?.shapes === shapes) return this.cache.deck;
		const deck = buildDeckTimeline(shapes, deckSlides(this.store.getShapesSorted(), this.isSlide), {
			isSlide: this.isSlide,
		});
		this.cache = { shapes, deck };
		return deck;
	}

	getState(): DeckTransportState {
		return this.state;
	}

	subscribe(listener: () => void): () => void {
		this.listeners.add(listener);
		return () => {
			this.listeners.delete(listener);
		};
	}

	/** Show the board at `time` (and stop playing). */
	seek(time: number): void {
		this.stopLoop();
		const t = Math.max(0, Math.min(time, this.deck().duration));
		this.update({ time: t, playing: false, waiting: false, active: true });
		this.apply(t);
	}

	/** Play from the play head (from the start when it is at the end). */
	play(): void {
		const deck = this.deck();
		if (deck.slides.length === 0) return;
		const from = this.state.time >= deck.duration ? 0 : this.state.time;
		this.update({ time: from, playing: true, waiting: false, active: true });
		this.apply(from);
		this.lastTick = this.now();
		this.loop();
	}

	pause(): void {
		this.stopLoop();
		this.update({ playing: false });
	}

	setStopAtClicks(on: boolean): void {
		this.update({ stopAtClicks: on });
	}

	/** Stop, go back to the start and show the board as it is. */
	stop(): void {
		this.stopLoop();
		this.fittedSlide = null;
		const wasActive = this.state.active;
		this.update({ time: 0, playing: false, waiting: false, active: false });
		if (wasActive && this.player.getState()?.mode === "scrub") this.player.reset();
	}

	destroy(): void {
		this.stop();
		this.unsubscribePlayer();
		this.listeners.clear();
	}

	private loop(): void {
		if (this.rafId !== null || !this.raf) return;
		const tick = () => {
			this.rafId = null;
			if (!this.state.playing) return;
			const nowMs = this.now();
			const deck = this.deck();
			const from = this.state.time;
			let to = Math.min(deck.duration, from + (nowMs - this.lastTick));
			this.lastTick = nowMs;
			const click = this.state.stopAtClicks ? clickBetween(deck, from, to) : null;
			if (click !== null) to = click;
			this.apply(to);
			if (click !== null) {
				this.update({ time: to, playing: false, waiting: true });
				return;
			}
			if (to >= deck.duration) {
				this.update({ time: to, playing: false });
				return;
			}
			this.update({ time: to });
			this.rafId = this.raf?.(tick) ?? null;
		};
		this.rafId = this.raf(tick);
	}

	private stopLoop(): void {
		if (this.rafId !== null) this.cancelRaf(this.rafId);
		this.rafId = null;
	}

	private apply(time: number): void {
		const pos = deckPositionAt(this.deck(), time);
		if (!pos) {
			this.player.reset();
			return;
		}
		if (pos.slideId !== this.fittedSlide) {
			this.fittedSlide = pos.slideId;
			const target = this.sceneBounds(pos.slideId);
			if (target) this.fit(target);
		}
		this.player.showAt(pos.slideId, pos.step, pos.elapsed, "scrub");
	}

	/** What the camera shows for a scene: the slide, or the box around the page scene's shapes. */
	private sceneBounds(sceneId: string): ShapeData | null {
		if (sceneId !== PAGE_SCENE_ID) return this.store.getShape(sceneId) ?? null;
		const scene = this.deck().slides.find((s) => s.slideId === PAGE_SCENE_ID);
		let box: { x0: number; y0: number; x1: number; y1: number } | null = null;
		for (const c of scene?.clips ?? []) {
			const s = this.store.getShape(c.shapeId);
			if (!s) continue;
			box = box
				? {
						x0: Math.min(box.x0, s.x),
						y0: Math.min(box.y0, s.y),
						x1: Math.max(box.x1, s.x + s.width),
						y1: Math.max(box.y1, s.y + s.height),
					}
				: { x0: s.x, y0: s.y, x1: s.x + s.width, y1: s.y + s.height };
		}
		if (!box) return null;
		return {
			id: PAGE_SCENE_ID,
			type: "page-scene",
			x: box.x0,
			y: box.y0,
			width: box.x1 - box.x0,
			height: box.y1 - box.y0,
		} as ShapeData;
	}

	private update(patch: Partial<DeckTransportState>): void {
		this.state = { ...this.state, ...patch };
		for (const l of this.listeners) l();
	}
}

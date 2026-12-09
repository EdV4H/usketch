// Host-facing API on the `ctx.services` seam (reference: the map plugin's map-service).
// Thin delegation to the plain operations and the player.
import {
	type BoardStore,
	type Command,
	type CommandRegistry,
	defineService,
	type ServiceRegistry,
	type ShapeData,
} from "@edv4h/usketch-shared";
import {
	applyPreset,
	type ClipTiming,
	clearAnimation,
	moveClipOrder,
	type PresetOptions,
	setClipTiming,
} from "./animation-ops.js";
import { addCamera, setCameraAspect } from "./camera.js";
import type { DeckTransport, DeckTransportState } from "./deck-player.js";
import type { DeckTimeline } from "./deck-timeline.js";
import { sceneIdOf } from "./page-model.js";
import type { AnimationPlayer, PlayerState } from "./player.js";
import type { AnimationPreset, PresetRegistry } from "./presets.js";
import { type IsSlide, type SlideTimeline, slideOf } from "./timeline.js";
import type { ShapeAnimation } from "./types.js";
import { readAnimation } from "./validate.js";

export interface AnimationApi {
	/** A shape's animation (validated), or null. */
	get(id: string): ShapeAnimation | null;
	/** The slide a shape plays in (null when it isn't in one). */
	slideOf(id: string): ShapeData | null;
	/** The scene a shape animates in: a camera's id, a slide's id, or PAGE_SCENE_ID. */
	sceneOf(id: string): string | null;
	/** Add a camera framing what this screen shows now, as the page's last stop. Returns its id. */
	addCamera(opts?: { aspect?: number }): string | null;
	/** Lock cameras to a width / height ratio. */
	setCameraAspect(ids: Iterable<string>, aspect: number): boolean;
	/** A slide's steps and clips. */
	timeline(slideId: string): SlideTimeline | null;
	/** Give shapes a preset's effect (see `applyPreset`). Returns whether anything changed. */
	applyPreset(
		ids: Iterable<string>,
		presetId: string,
		opts?: Omit<PresetOptions, "isSlide">,
	): boolean;
	setTiming(ids: Iterable<string>, timing: ClipTiming): boolean;
	moveOrder(id: string, direction: -1 | 1): boolean;
	clear(ids: Iterable<string>): boolean;
	presets(): AnimationPreset[];
	registerPreset(preset: AnimationPreset): () => void;
	/** Play a slide's animations on this screen (edit-time preview). */
	preview(slideId: string): void;
	/** Show a step of a slide, as a presentation does. */
	showStep(slideId: string, step: number, opts?: { animate?: boolean }): void;
	stop(): void;
	getState(): PlayerState | null;
	subscribe(listener: () => void): () => void;
	/** The whole presentation on one time axis (for the timeline panel), played on this screen. */
	deck: DeckApi;
}

export interface DeckApi {
	timeline(): DeckTimeline;
	/** Show the board at `time` ms on the deck's axis. */
	seek(time: number): void;
	play(): void;
	pause(): void;
	/** Back to the start, showing the board as it is. */
	stop(): void;
	/** Whether playing stops at each ▼ (a step that waits for a click). */
	setStopAtClicks(on: boolean): void;
	getState(): DeckTransportState;
	subscribe(listener: () => void): () => void;
}

export const animationService = defineService<AnimationApi>("usketch-plugin-animation");

export function createAnimationApi(deps: {
	store: BoardStore;
	commands: CommandRegistry;
	player: AnimationPlayer;
	presets: PresetRegistry;
	isSlide: IsSlide;
	transport: DeckTransport;
}): AnimationApi {
	const { store, commands, player, presets, isSlide, transport } = deps;
	const run = (cmd: Command | null): boolean => {
		if (!cmd) return false;
		commands.execute(cmd);
		return true;
	};
	return {
		get: (id) => readAnimation(store.getShape(id)),
		slideOf: (id) => {
			const shape = store.getShape(id);
			return shape ? slideOf(store.getShapes(), shape, isSlide) : null;
		},
		sceneOf: (id) => {
			const shape = store.getShape(id);
			return shape ? sceneIdOf(store.getShapes(), shape, isSlide) : null;
		},
		addCamera: (opts) => {
			const screen = {
				width: typeof window !== "undefined" ? window.innerWidth : 1280,
				height: typeof window !== "undefined" ? window.innerHeight : 800,
			};
			const { command, id } = addCamera(store, store.getViewport(), screen, {
				aspect: opts?.aspect,
				isSlide,
			});
			commands.execute(command);
			store.setSelection([id]);
			return id;
		},
		setCameraAspect: (ids, aspect) => run(setCameraAspect(store, ids, aspect)),
		timeline: (slideId) => player.timeline(slideId),
		applyPreset: (ids, presetId, opts) => {
			const preset = presets.get(presetId);
			return preset ? run(applyPreset(store, ids, preset, { ...opts, isSlide })) : false;
		},
		setTiming: (ids, timing) => run(setClipTiming(store, ids, timing, presets)),
		moveOrder: (id, direction) => run(moveClipOrder(store, id, direction, isSlide)),
		clear: (ids) => run(clearAnimation(store, ids)),
		presets: () => presets.list(),
		registerPreset: (preset) => presets.register(preset),
		preview: (slideId) => player.preview(slideId),
		showStep: (slideId, step, opts) =>
			player.showStep(slideId, step, { animate: opts?.animate ?? true }),
		stop: () => player.reset(),
		getState: () => player.getState(),
		subscribe: (listener) => player.subscribe(listener),
		deck: {
			timeline: () => transport.deck(),
			seek: (time) => transport.seek(time),
			play: () => transport.play(),
			pause: () => transport.pause(),
			stop: () => transport.stop(),
			setStopAtClicks: (on) => transport.setStopAtClicks(on),
			getState: () => transport.getState(),
			subscribe: (listener) => transport.subscribe(listener),
		},
	};
}

/** Host accessor: `getAnimationApi(app.services)?.preview(slideId)`. */
export function getAnimationApi(services: ServiceRegistry): AnimationApi | undefined {
	return animationService.get(services);
}

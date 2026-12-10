// Editing operations. Plain functions over the BoardStore that return an undoable
// Command (or null when nothing changes), per docs/plugin-system-design.md: the HUD
// and the service only call these.
import {
	type BoardStore,
	type Command,
	compareZIndex,
	generateId,
	type ShapeData,
	zIndexBetween,
} from "@edv4h/usketch-shared";
import { createBatchUpdateShapesCommand } from "@edv4h/usketch-store";
import {
	defaultIsSlide,
	type IsSlide,
	isCamera,
	pageModel,
	sceneClips,
	sceneIdOf,
} from "./page-model.js";
import type { AnimationPreset, SlideDirection } from "./presets.js";
import { ANIMATION_KEY, type AnimationClip, type ClipStart, type ShapeAnimation } from "./types.js";
import { MAX_CLIP_MS, MAX_DELAY_MS, readAnimation } from "./validate.js";

type Update = { id: string; from: Partial<ShapeData>; to: Partial<ShapeData> };

function toCommand(store: BoardStore, updates: Update[]): Command | null {
	return updates.length > 0 ? createBatchUpdateShapesCommand(store, updates) : null;
}

function update(shape: ShapeData, next: ShapeAnimation | null): Update {
	return {
		id: shape.id,
		from: { [ANIMATION_KEY]: shape[ANIMATION_KEY] },
		to: { [ANIMATION_KEY]: next ?? undefined },
	};
}

/** The shapes among `ids`, slides and cameras excluded, in z-order (so new clips are ordered back to front). */
function targetShapes(store: BoardStore, ids: Iterable<string>, isSlide: IsSlide): ShapeData[] {
	const out: ShapeData[] = [];
	for (const id of ids) {
		const s = store.getShape(id);
		if (s && !isSlide(s) && !isCamera(s)) out.push(s);
	}
	return out.sort((a, b) => compareZIndex(a.zIndex, b.zIndex));
}

/**
 * An order key at the end of `shape`'s scene: after every clip in it (and `extra`,
 * keys handed out in the same batch), and — with cameras — before the next camera.
 */
export function orderAtEnd(
	shapes: ReadonlyMap<string, ShapeData>,
	shape: ShapeData,
	isSlide: IsSlide,
	extra: readonly string[] = [],
): string {
	const model = pageModel(shapes, isSlide);
	const sceneId = sceneIdOf(shapes, shape, isSlide);
	const at = model.scenes.findIndex((s) => s.id === sceneId);
	const scene = model.scenes[at];
	// A scene not there yet (a new camera): the very end of the page.
	const next =
		model.mode === "camera" && at >= 0
			? model.scenes[at + 1]?.camera?.clip.trigger.order
			: undefined;
	const own = scene
		? [
				...(scene.camera ? [scene.camera.clip.trigger.order] : []),
				...scene.clips.map((c) => c.clip.trigger.order),
			]
		: model.all.map((c) => c.clip.trigger.order);
	const keys = [...own, ...extra.filter((k) => next === undefined || k < next)];
	const last = keys.sort().at(-1) ?? null;
	try {
		return zIndexBetween(last, next ?? null);
	} catch {
		try {
			return zIndexBetween(last, null);
		} catch {
			return zIndexBetween(null, null); // a malformed key from a peer: start a fresh one
		}
	}
}

export interface PresetOptions {
	/** Milliseconds; default: the preset's. */
	duration?: number;
	direction?: SlideDirection;
	/** For a new clip; default "click". */
	start?: ClipStart;
	isSlide?: IsSlide;
}

function buildTracks(preset: AnimationPreset, duration: number, direction: SlideDirection) {
	return preset.tracks({ duration, direction });
}

/**
 * Give each shape among `ids` the effect `preset`: it replaces the shape's first
 * clip (keeping its place in the slide's order and its start), or adds one at the
 * end of the slide's order. Undoable.
 */
export function applyPreset(
	store: BoardStore,
	ids: Iterable<string>,
	preset: AnimationPreset,
	opts: PresetOptions = {},
): Command | null {
	const isSlide = opts.isSlide ?? defaultIsSlide;
	const shapes = store.getShapes();
	const updates: Update[] = [];
	const newOrders: string[] = [];
	for (const shape of targetShapes(store, ids, isSlide)) {
		const anim = readAnimation(shape);
		const first = anim?.clips[0];
		const duration = clampMs(
			finiteOr(opts.duration, first?.duration ?? preset.duration),
			MAX_CLIP_MS,
		);
		const direction = opts.direction ?? first?.direction ?? "down";
		let clip: AnimationClip;
		if (first) {
			clip = {
				...first,
				kind: preset.kind,
				preset: preset.id,
				duration,
				tracks: buildTracks(preset, duration, direction),
			};
			if (preset.directional) clip.direction = direction;
			else delete clip.direction;
			if (opts.start) clip.trigger = { ...first.trigger, start: opts.start };
		} else {
			const order = orderAtEnd(shapes, shape, isSlide, newOrders);
			newOrders.push(order);
			clip = {
				id: generateId(),
				kind: preset.kind,
				preset: preset.id,
				trigger: { kind: "step", order, start: opts.start ?? "click" },
				duration,
				tracks: buildTracks(preset, duration, direction),
			};
			if (preset.directional) clip.direction = direction;
		}
		const clips = anim ? [clip, ...anim.clips.slice(1)] : [clip];
		updates.push(update(shape, { v: 1, clips }));
	}
	return toCommand(store, updates);
}

/** Clamp to [0, max] whole ms. Non-finite input (NaN from a half-typed field, bad peer data) gives 0. */
function clampMs(ms: number, max: number): number {
	if (!Number.isFinite(ms)) return 0;
	return Math.min(max, Math.max(0, Math.round(ms)));
}

function finiteOr(value: number | undefined, fallback: number): number {
	return value !== undefined && Number.isFinite(value) ? value : fallback;
}

export interface ClipTiming {
	start?: ClipStart;
	/** Milliseconds. */
	duration?: number;
	/** Milliseconds. */
	delay?: number;
}

/**
 * Change the first clip's start / length / delay on each shape among `ids` that has
 * one. A new length rescales the clip's keyframes. Undoable.
 */
export function setClipTiming(
	store: BoardStore,
	ids: Iterable<string>,
	timing: ClipTiming,
	presets?: { get(id: string): AnimationPreset | undefined },
): Command | null {
	const updates: Update[] = [];
	for (const id of ids) {
		const shape = store.getShape(id);
		const anim = readAnimation(shape);
		const first = anim?.clips[0];
		if (!shape || !anim || !first) continue;
		const clip: AnimationClip = { ...first, trigger: { ...first.trigger } };
		if (timing.start) clip.trigger.start = timing.start;
		if (timing.delay !== undefined && Number.isFinite(timing.delay)) {
			const d = clampMs(timing.delay, MAX_DELAY_MS);
			if (d > 0) clip.trigger.delay = d;
			else delete clip.trigger.delay;
		}
		if (timing.duration !== undefined && Number.isFinite(timing.duration)) {
			const duration = Math.max(1, clampMs(timing.duration, MAX_CLIP_MS));
			const preset = clip.preset ? presets?.get(clip.preset) : undefined;
			const k = first.duration > 0 ? duration / first.duration : 1;
			clip.tracks = preset
				? preset.tracks({ duration, direction: clip.direction ?? "down" })
				: Object.fromEntries(
						Object.entries(first.tracks).map(([p, keys]) => [
							p,
							keys?.map((key) => ({ ...key, t: key.t * k })),
						]),
					);
			clip.duration = duration;
		}
		if (JSON.stringify(clip) === JSON.stringify(first)) continue;
		updates.push(update(shape, { v: 1, clips: [clip, ...anim.clips.slice(1)] }));
	}
	return toCommand(store, updates);
}

/** Take every animation off the shapes among `ids`. Undoable. */
export function clearAnimation(store: BoardStore, ids: Iterable<string>): Command | null {
	const updates: Update[] = [];
	for (const id of ids) {
		const shape = store.getShape(id);
		if (shape?.[ANIMATION_KEY] === undefined) continue;
		updates.push(update(shape, null));
	}
	return toCommand(store, updates);
}

/**
 * Move `shapeId`'s first clip one place earlier (-1) or later (1) in its slide's
 * order. Undoable; null at either end.
 */
export function moveClipOrder(
	store: BoardStore,
	shapeId: string,
	direction: -1 | 1,
	isSlide: IsSlide = defaultIsSlide,
): Command | null {
	const shapes = store.getShapes();
	const shape = shapes.get(shapeId);
	const anim = readAnimation(shape);
	const first = anim?.clips[0];
	if (!shape || !anim || !first) return null;
	// With cameras the page is one list (a clip can move past a camera, and a camera
	// itself moves among the clips); otherwise within its slide.
	const model = pageModel(shapes, isSlide);
	const list =
		model.mode === "camera"
			? model.all
			: sceneClips(shapes, sceneIdOf(shapes, shape, isSlide), isSlide);
	const at = list.findIndex((c) => c.shapeId === shapeId && c.clip.id === first.id);
	if (at < 0) return null;
	const target = at + direction;
	if (target < 0 || target >= list.length) return null;
	// New key between the neighbour we jump over and the one past it.
	const lo = direction === 1 ? list[target] : list[target - 1];
	const hi = direction === 1 ? list[target + 1] : list[target];
	let order: string;
	try {
		order = zIndexBetween(lo?.clip.trigger.order ?? null, hi?.clip.trigger.order ?? null);
	} catch {
		return null; // neighbours share a key (two clients added at once): leave it
	}
	const clip: AnimationClip = { ...first, trigger: { ...first.trigger, order } };
	return toCommand(store, [update(shape, { v: 1, clips: [clip, ...anim.clips.slice(1)] })]);
}

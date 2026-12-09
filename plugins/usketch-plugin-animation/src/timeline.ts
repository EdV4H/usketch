// Which clips a slide has, in which step, and when each starts. Pure; nothing here
// is stored — the slide's timeline is rebuilt from the shapes' own `x-animation`.
import { compareZIndex, type ShapeData } from "@edv4h/usketch-shared";
import type { AnimationClip } from "./types.js";
import { readAnimation } from "./validate.js";

/**
 * Id of the page's own scene: shapes that are in no slide animate in it (they play from
 * the timeline / preview, not from the presentation's →).
 */
export const PAGE_SCENE_ID = "__page__";

/** Decides which shapes are slides. Default: frames. */
export type IsSlide = (shape: ShapeData) => boolean;
export const defaultIsSlide: IsSlide = (s) => s.type === "frame";

export interface ScheduledClip {
	shapeId: string;
	clip: AnimationClip;
	/** The step it plays in (0 = as soon as the slide is shown, 1 = first →, …). */
	step: number;
	/** Milliseconds from the start of its step. */
	start: number;
	end: number;
}

export interface SlideTimeline {
	slideId: string;
	/** In play order. */
	clips: ScheduledClip[];
	/** Number of → presses the slide's animations add. */
	stepCount: number;
	/** Length of each step (index 0 … stepCount), ms. */
	stepDurations: number[];
}

function center(s: ShapeData): { x: number; y: number } {
	return { x: s.x + s.width / 2, y: s.y + s.height / 2 };
}

function inside(p: { x: number; y: number }, s: ShapeData): boolean {
	return p.x >= s.x && p.x <= s.x + s.width && p.y >= s.y && p.y <= s.y + s.height;
}

/**
 * The slide a shape belongs to: its nearest ancestor that is a slide, or — for a
 * shape with no slide ancestor — the front-most slide its centre is inside.
 */
export function slideOf(
	shapes: ReadonlyMap<string, ShapeData>,
	shape: ShapeData,
	isSlide: IsSlide = defaultIsSlide,
): ShapeData | null {
	let cur: ShapeData | undefined = shape;
	for (let depth = 0; cur && depth < 64; depth++) {
		if (cur !== shape && isSlide(cur)) return cur;
		cur = typeof cur.parentId === "string" ? shapes.get(cur.parentId) : undefined;
	}
	if (isSlide(shape)) return null;
	const c = center(shape);
	let best: ShapeData | null = null;
	for (const s of shapes.values()) {
		if (s.id === shape.id || !isSlide(s) || !inside(c, s)) continue;
		if (!best || compareZIndex(s.zIndex, best.zIndex) > 0) best = s;
	}
	return best;
}

/** Compare clips by their order in the slide (ties: shape id, then clip id, so every client agrees). */
export function compareClipOrder(
	a: { shapeId: string; clip: AnimationClip },
	b: { shapeId: string; clip: AnimationClip },
): number {
	const o =
		a.clip.trigger.order < b.clip.trigger.order
			? -1
			: a.clip.trigger.order > b.clip.trigger.order
				? 1
				: 0;
	if (o !== 0) return o;
	if (a.shapeId !== b.shapeId) return a.shapeId < b.shapeId ? -1 : 1;
	return a.clip.id < b.clip.id ? -1 : a.clip.id > b.clip.id ? 1 : 0;
}

/** Every animated shape's clips in `slide`, unscheduled, in order. */
export function slideClips(
	shapes: ReadonlyMap<string, ShapeData>,
	slide: ShapeData,
	isSlide: IsSlide = defaultIsSlide,
): { shapeId: string; clip: AnimationClip }[] {
	const out: { shapeId: string; clip: AnimationClip }[] = [];
	for (const s of shapes.values()) {
		if (s.id === slide.id) continue;
		const anim = readAnimation(s);
		if (!anim) continue;
		if (slideOf(shapes, s, isSlide)?.id !== slide.id) continue;
		for (const clip of anim.clips) out.push({ shapeId: s.id, clip });
	}
	return out.sort(compareClipOrder);
}

/** The scene a shape animates in: its slide's id, or {@link PAGE_SCENE_ID} when it is in none. */
export function sceneIdOf(
	shapes: ReadonlyMap<string, ShapeData>,
	shape: ShapeData,
	isSlide: IsSlide = defaultIsSlide,
): string {
	return slideOf(shapes, shape, isSlide)?.id ?? PAGE_SCENE_ID;
}

/** Every animated shape's clips in a scene (a slide's id or {@link PAGE_SCENE_ID}), in order. */
export function sceneClips(
	shapes: ReadonlyMap<string, ShapeData>,
	sceneId: string,
	isSlide: IsSlide = defaultIsSlide,
): { shapeId: string; clip: AnimationClip }[] {
	if (sceneId !== PAGE_SCENE_ID) {
		const slide = shapes.get(sceneId);
		return slide ? slideClips(shapes, slide, isSlide) : [];
	}
	const out: { shapeId: string; clip: AnimationClip }[] = [];
	for (const s of shapes.values()) {
		if (isSlide(s)) continue;
		const anim = readAnimation(s);
		if (!anim || slideOf(shapes, s, isSlide)) continue;
		for (const clip of anim.clips) out.push({ shapeId: s.id, clip });
	}
	return out.sort(compareClipOrder);
}

/**
 * Schedule a slide's clips into steps (PowerPoint's rules): "click" starts a new
 * step, "with" starts with the previous clip, "after" starts when the previous clip
 * ends. Clips before the first "click" play as soon as the slide is shown (step 0).
 */
export function buildSlideTimeline(
	shapes: ReadonlyMap<string, ShapeData>,
	slide: ShapeData,
	isSlide: IsSlide = defaultIsSlide,
): SlideTimeline {
	return scheduleClips(slide.id, slideClips(shapes, slide, isSlide));
}

/** {@link buildSlideTimeline} for any scene, the page's own included. */
export function buildSceneTimeline(
	shapes: ReadonlyMap<string, ShapeData>,
	sceneId: string,
	isSlide: IsSlide = defaultIsSlide,
): SlideTimeline {
	return scheduleClips(sceneId, sceneClips(shapes, sceneId, isSlide));
}

function scheduleClips(
	sceneId: string,
	list: readonly { shapeId: string; clip: AnimationClip }[],
): SlideTimeline {
	const clips: ScheduledClip[] = [];
	const stepDurations = [0];
	let step = 0;
	let prev: { start: number; end: number } | null = null;
	for (const { shapeId, clip } of list) {
		let base: number;
		if (clip.trigger.start === "click") {
			step += 1;
			stepDurations.push(0);
			base = 0;
		} else if (clip.trigger.start === "with") {
			base = prev?.start ?? 0;
		} else {
			base = prev?.end ?? 0;
		}
		const start = base + (clip.trigger.delay ?? 0);
		const end = start + clip.duration;
		clips.push({ shapeId, clip, step, start, end });
		stepDurations[step] = Math.max(stepDurations[step] ?? 0, end);
		prev = { start, end };
	}
	return { slideId: sceneId, clips, stepCount: step, stepDurations };
}

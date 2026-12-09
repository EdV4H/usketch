// How a page's animations are cut into scenes. Pure, cached per shapes map.
//
// - Camera mode (the page has camera shapes): the page is ONE timeline. Every clip
//   is ordered by its `order` key; each camera's own clip is a stop, and the clips
//   after it (until the next camera) are that camera's scene. Clips before the first
//   camera play in the first camera's scene. Frames are just shapes.
// - Slide mode (no cameras): each slide (frame by default) is a scene holding the
//   shapes inside it; shapes in no slide make the page's own scene.
import { compareZIndex, type ShapeData } from "@edv4h/usketch-shared";
import { type AnimationClip, CAMERA_SHAPE_TYPE } from "./types.js";
import { readAnimation } from "./validate.js";

/** Decides which shapes are slides (slide mode). Default: frames. */
export type IsSlide = (shape: ShapeData) => boolean;
export const defaultIsSlide: IsSlide = (s) => s.type === "frame";

/**
 * Id of the page's own scene (slide mode): shapes that are in no slide animate in it
 * (they play from the timeline / preview, not from the presentation's →).
 */
export const PAGE_SCENE_ID = "__page__";

export interface OrderedClip {
	shapeId: string;
	clip: AnimationClip;
}

export interface Scene {
	/** A slide's id, a camera's id, or PAGE_SCENE_ID. */
	id: string;
	/** The camera's own clip (camera mode). */
	camera?: OrderedClip;
	/** The scene's clips in play order (camera clips excluded). */
	clips: OrderedClip[];
}

export interface PageModel {
	mode: "camera" | "slides";
	/** In play order (camera mode: camera order; slide mode: the page's scene, then slides back to front). */
	scenes: Scene[];
	/** Camera mode: every clip, cameras included, in order. */
	all: OrderedClip[];
}

export function isCamera(shape: ShapeData | undefined): boolean {
	return shape?.type === CAMERA_SHAPE_TYPE;
}

/** Compare clips by their order key (ties: shape id, then clip id, so every client agrees). */
export function compareClipOrder(a: OrderedClip, b: OrderedClip): number {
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
	return frontMostContaining(shapes, shape, isSlide);
}

/** The front-most shape matching `pick` whose box holds `shape`'s centre. */
export function frontMostContaining(
	shapes: ReadonlyMap<string, ShapeData>,
	shape: ShapeData,
	pick: (s: ShapeData) => boolean,
): ShapeData | null {
	const c = center(shape);
	let best: ShapeData | null = null;
	for (const s of shapes.values()) {
		if (s.id === shape.id || !pick(s) || !inside(c, s)) continue;
		if (!best || compareZIndex(s.zIndex, best.zIndex) > 0) best = s;
	}
	return best;
}

const cache = new WeakMap<ReadonlyMap<string, ShapeData>, Map<IsSlide, PageModel>>();

export function pageModel(
	shapes: ReadonlyMap<string, ShapeData>,
	isSlide: IsSlide = defaultIsSlide,
): PageModel {
	let byIsSlide = cache.get(shapes);
	if (!byIsSlide) {
		byIsSlide = new Map();
		cache.set(shapes, byIsSlide);
	}
	const hit = byIsSlide.get(isSlide);
	if (hit) return hit;
	const model = buildPageModel(shapes, isSlide);
	byIsSlide.set(isSlide, model);
	return model;
}

function buildPageModel(shapes: ReadonlyMap<string, ShapeData>, isSlide: IsSlide): PageModel {
	const all: OrderedClip[] = [];
	let hasCamera = false;
	for (const s of shapes.values()) {
		const anim = readAnimation(s);
		if (!anim) continue;
		const cam = isCamera(s);
		for (const clip of anim.clips) {
			// A camera has exactly one clip, its stop; anything else on it is ignored.
			if (cam !== (clip.kind === "camera")) continue;
			if (cam) hasCamera = true;
			all.push({ shapeId: s.id, clip });
			if (cam) break;
		}
	}
	all.sort(compareClipOrder);

	if (hasCamera) {
		const scenes: Scene[] = [];
		const before: OrderedClip[] = [];
		for (const c of all) {
			if (c.clip.kind === "camera") scenes.push({ id: c.shapeId, camera: c, clips: [] });
			else (scenes.at(-1)?.clips ?? before).push(c);
		}
		scenes[0]?.clips.unshift(...before);
		return { mode: "camera", scenes, all };
	}

	const bySlide = new Map<string, OrderedClip[]>();
	const page: OrderedClip[] = [];
	for (const c of all) {
		const shape = shapes.get(c.shapeId);
		if (!shape || isSlide(shape)) continue;
		const slide = slideOf(shapes, shape, isSlide);
		if (!slide) {
			page.push(c);
			continue;
		}
		const list = bySlide.get(slide.id);
		if (list) list.push(c);
		else bySlide.set(slide.id, [c]);
	}
	const scenes: Scene[] = [];
	if (page.length > 0) scenes.push({ id: PAGE_SCENE_ID, clips: page });
	const slides = [...shapes.values()]
		.filter((s) => isSlide(s))
		.sort((a, b) => compareZIndex(a.zIndex, b.zIndex));
	for (const s of slides) scenes.push({ id: s.id, clips: bySlide.get(s.id) ?? [] });
	return { mode: "slides", scenes, all };
}

/** The scene `shape` animates in (or would, if it got a clip now). */
export function sceneIdOf(
	shapes: ReadonlyMap<string, ShapeData>,
	shape: ShapeData,
	isSlide: IsSlide = defaultIsSlide,
): string {
	const model = pageModel(shapes, isSlide);
	if (model.mode === "slides") return slideOf(shapes, shape, isSlide)?.id ?? PAGE_SCENE_ID;
	if (isCamera(shape)) return shape.id;
	const found = model.scenes.find((sc) => sc.clips.some((c) => c.shapeId === shape.id));
	if (found) return found.id;
	// No clip yet: the camera that frames it, else the last one.
	const framing = frontMostContaining(shapes, shape, (s) => isCamera(s) && hasScene(model, s.id));
	return framing?.id ?? (model.scenes.at(-1)?.id as string);
}

function hasScene(model: PageModel, id: string): boolean {
	return model.scenes.some((s) => s.id === id);
}

/** A scene's clips in play order ([] for an unknown scene). */
export function sceneClips(
	shapes: ReadonlyMap<string, ShapeData>,
	sceneId: string,
	isSlide: IsSlide = defaultIsSlide,
): OrderedClip[] {
	return pageModel(shapes, isSlide).scenes.find((s) => s.id === sceneId)?.clips ?? [];
}

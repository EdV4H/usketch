// Which clips a slide has, in which step, and when each starts. Pure; nothing here
// is stored — the slide's timeline is rebuilt from the shapes' own `x-animation`.
import type { ShapeData } from "@edv4h/usketch-shared";
import { defaultIsSlide, type IsSlide, type OrderedClip, sceneClips } from "./page-model.js";
import type { AnimationClip } from "./types.js";

export {
	compareClipOrder,
	defaultIsSlide,
	type IsSlide,
	PAGE_SCENE_ID,
	sceneClips,
	sceneIdOf,
	slideOf,
} from "./page-model.js";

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

/** Every animated shape's clips in `slide`, unscheduled, in order. */
export function slideClips(
	shapes: ReadonlyMap<string, ShapeData>,
	slide: ShapeData,
	isSlide: IsSlide = defaultIsSlide,
): OrderedClip[] {
	return sceneClips(shapes, slide.id, isSlide);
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
	return scheduleClips(slide.id, sceneClips(shapes, slide.id, isSlide));
}

/** {@link buildSlideTimeline} for any scene: a slide, a camera, or the page's own. */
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

// The whole presentation on one time axis: each slide's camera move, then its steps,
// each step after the first waiting for a click (▼). Pure and never stored — it is
// rebuilt from the slides' own timelines (which come from the shapes' `x-animation`).
import type { ShapeData } from "@edv4h/usketch-shared";
import { pageModel } from "./page-model.js";
import {
	buildSceneTimeline,
	buildSlideTimeline,
	defaultIsSlide,
	type IsSlide,
	PAGE_SCENE_ID,
	type ScheduledClip,
	type SlideTimeline,
} from "./timeline.js";

export interface DeckStep {
	step: number;
	/** Absolute start on the deck's axis (ms). */
	start: number;
	end: number;
	/** Whether a click (→) starts it (every step but the first). */
	waits: boolean;
}

export interface DeckClip extends ScheduledClip {
	slideId: string;
	/** Absolute start / end on the deck's axis (ms). */
	at: number;
	until: number;
}

export interface DeckSlide {
	/** The scene: a camera's id, a slide's id, or PAGE_SCENE_ID (shapes in no slide; first, no camera move). */
	slideId: string;
	index: number;
	/** Absolute start of the slide (its camera move begins here). */
	start: number;
	/** Where its first step begins (after the camera move). */
	contentStart: number;
	end: number;
	steps: DeckStep[];
	clips: DeckClip[];
	timeline: SlideTimeline;
}

export interface DeckTimeline {
	slides: DeckSlide[];
	duration: number;
	/** Absolute times of every ▼ (a step that waits for a click), in order. */
	clicks: number[];
}

export interface DeckOptions {
	isSlide?: IsSlide;
	/** Length shown for the camera moving to a slide (ms). */
	cameraMs?: number;
	/** Shortest length a step is shown with, so a step with nothing in it can still be seen (ms). */
	minStepMs?: number;
}

export const DECK_CAMERA_MS = 600;
export const DECK_MIN_STEP_MS = 300;

/** The deck's slides in presentation order (as the presentation plugin orders them: back to front). Unused with cameras. */
export function deckSlides(
	shapesSorted: readonly ShapeData[],
	isSlide: IsSlide = defaultIsSlide,
): ShapeData[] {
	return shapesSorted.filter((s) => isSlide(s));
}

export function buildDeckTimeline(
	shapes: ReadonlyMap<string, ShapeData>,
	slides: readonly ShapeData[],
	opts: DeckOptions = {},
): DeckTimeline {
	const isSlide = opts.isSlide ?? defaultIsSlide;
	const cameraMs = opts.cameraMs ?? DECK_CAMERA_MS;
	const minStep = opts.minStepMs ?? DECK_MIN_STEP_MS;
	const out: DeckSlide[] = [];
	const clicks: number[] = [];
	let t = 0;
	const scenes: { id: string; timeline: SlideTimeline; move: number }[] = [];
	const model = pageModel(shapes, isSlide);
	if (model.mode === "camera") {
		// One timeline: each camera is a stop, its clip's duration the camera move.
		for (const sc of model.scenes) {
			scenes.push({
				id: sc.id,
				timeline: buildSceneTimeline(shapes, sc.id, isSlide),
				move: sc.camera?.clip.duration ?? cameraMs,
			});
		}
	} else {
		const page = buildSceneTimeline(shapes, PAGE_SCENE_ID, isSlide);
		if (page.clips.length > 0) scenes.push({ id: PAGE_SCENE_ID, timeline: page, move: 0 });
		for (const slide of slides) {
			scenes.push({
				id: slide.id,
				timeline: buildSlideTimeline(shapes, slide, isSlide),
				move: cameraMs,
			});
		}
	}
	scenes.forEach(({ id, timeline, move }, index) => {
		const start = t;
		const contentStart = start + move;
		// Going on to the next slide / camera is a → too.
		if (index > 0) clicks.push(start);
		const steps: DeckStep[] = [];
		let cursor = contentStart;
		for (let k = 0; k <= timeline.stepCount; k++) {
			const length = timeline.stepDurations[k] ?? 0;
			// Step 0 with nothing in it takes no room; a click step always shows.
			const shown = k === 0 ? length : Math.max(minStep, length);
			steps.push({ step: k, start: cursor, end: cursor + shown, waits: k > 0 });
			if (k > 0) clicks.push(cursor);
			cursor += shown;
		}
		const stepStart = (k: number) => steps[k]?.start ?? contentStart;
		const clips = timeline.clips.map((c) => ({
			...c,
			slideId: id,
			at: stepStart(c.step) + c.start,
			until: stepStart(c.step) + c.end,
		}));
		// Leave a beat after the last step so the slide can be read before the next one.
		const end = Math.max(cursor, contentStart) + minStep;
		out.push({ slideId: id, index, start, contentStart, end, steps, clips, timeline });
		t = end;
	});
	return { slides: out, duration: t, clicks };
}

export interface DeckPosition {
	slideId: string;
	slideIndex: number;
	step: number;
	/** Milliseconds into the step (0 while the camera moves). */
	elapsed: number;
}

/** Which slide / step / moment is at time `t` on the deck's axis. Null for an empty deck. */
export function deckPositionAt(deck: DeckTimeline, t: number): DeckPosition | null {
	if (deck.slides.length === 0) return null;
	const time = Math.max(0, Math.min(t, deck.duration));
	let slide = deck.slides[deck.slides.length - 1] as DeckSlide;
	for (const s of deck.slides) {
		if (time < s.end) {
			slide = s;
			break;
		}
	}
	if (time < slide.contentStart) {
		return { slideId: slide.slideId, slideIndex: slide.index, step: 0, elapsed: 0 };
	}
	let step = slide.steps[0] as DeckStep;
	for (const s of slide.steps) {
		if (time >= s.start) step = s;
	}
	return {
		slideId: slide.slideId,
		slideIndex: slide.index,
		step: step.step,
		elapsed: time - step.start,
	};
}

/** The first ▼ in (from, to], or null. */
export function clickBetween(deck: DeckTimeline, from: number, to: number): number | null {
	for (const c of deck.clicks) if (c > from && c <= to) return c;
	return null;
}

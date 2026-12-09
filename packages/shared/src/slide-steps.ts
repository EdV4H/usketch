// A seam between a presentation (which walks slides with → / ←) and a plugin that
// adds steps inside a slide (e.g. animations that play one per →). The presentation
// looks the provider up every time it needs it, so the two plugins can be set up in
// any order, and neither depends on the other's package.
import { defineService } from "./service.js";
import type { ShapeData } from "./types/shape.js";

export interface SlideStepProvider {
	/** How many extra steps (→ presses) `slide` has. 0 = none. */
	stepCount(slide: ShapeData): number;
	/**
	 * The presenter is now on `step` of `slide` (0 = the slide just shown, before
	 * any extra step). `animate` is true when they moved forward by exactly one step
	 * (or entered the slide forward), so the step's motion should play; otherwise
	 * jump straight to the step's end state.
	 */
	showStep(slide: ShapeData, step: number, opts: { animate: boolean }): void;
	/** The presentation ended: draw everything as it is in the board again. */
	reset(): void;
}

/** Only one provider at a time (re-providing replaces). */
export const slideStepService = defineService<SlideStepProvider>("slide-steps");

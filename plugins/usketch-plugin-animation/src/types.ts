// The data a shape carries for its animations (`x-animation`). Synced and undoable
// like any other shape field; playback never writes it.
import type { ShapeData } from "@edv4h/usketch-shared";

/** Shape key holding {@link ShapeAnimation}. */
export const ANIMATION_KEY = "x-animation" as const;

/**
 * What a keyframe track animates. Position and rotation are OFFSETS from where the
 * shape sits on the board, so moving the shape keeps its animation.
 * - `dx` / `dy`: world units added to x / y
 * - `rotate`: degrees added to the rotation
 * - `scale`: multiplier around the centre (1 = as is)
 * - `opacity`: multiplier (1 = as is, 0 = invisible)
 */
export type AnimProp = "dx" | "dy" | "rotate" | "scale" | "opacity";

export const ANIM_PROPS: readonly AnimProp[] = ["dx", "dy", "rotate", "scale", "opacity"];

/** The value a property has when no clip changes it. */
export const NEUTRAL: Readonly<Record<AnimProp, number>> = {
	dx: 0,
	dy: 0,
	rotate: 0,
	scale: 1,
	opacity: 1,
};

export type EaseName = "linear" | "ease-in" | "ease-out" | "ease-in-out" | "back-out";

/** A cubic-bezier (x1, y1, x2, y2), like CSS. */
export type CubicBezier = readonly [number, number, number, number];

export interface Keyframe {
	/** Milliseconds from the clip's start. */
	t: number;
	v: number;
	/** How to move to the NEXT keyframe. Default `"ease-in-out"`. */
	ease?: EaseName | CubicBezier;
}

/** When a clip starts during a presentation (PowerPoint's "On click / With previous / After previous"). */
export type ClipStart = "click" | "with" | "after";

export interface StepTrigger {
	kind: "step";
	/**
	 * Order in the slide (a fractional index like `zIndex`, so moving one clip is one
	 * update). Which slide: the one the shape is in.
	 */
	order: string;
	start: ClipStart;
	/** Milliseconds to wait after the clip would start. */
	delay?: number;
}

/**
 * Just a label for UIs (colours, grouping) — playback only reads the tracks — except
 * "camera": a camera shape's own clip, a stop the presentation moves the view to
 * (its duration is the camera move; it has no tracks).
 */
export type ClipKind = "entrance" | "emphasis" | "exit" | "custom" | "camera";

/** Shape type of a camera: a box (of a fixed aspect ratio) the screen shows at a stop. */
export const CAMERA_SHAPE_TYPE = "camera";

export interface AnimationClip {
	id: string;
	kind: ClipKind;
	/** The preset that made it (for the HUD), if any. */
	preset?: string;
	/** The direction the preset was made with (slide-in / slide-out). */
	direction?: "up" | "down" | "left" | "right";
	trigger: StepTrigger;
	/** Milliseconds. */
	duration: number;
	/**
	 * Keyframes per property. Before the clip starts the first keyframe's value holds,
	 * after it ends the last one's — so an entrance that starts at opacity 0 keeps the
	 * shape invisible until its step, and an exit ending at 0 keeps it gone.
	 */
	tracks: Partial<Record<AnimProp, Keyframe[]>>;
}

export interface ShapeAnimation {
	v: 1;
	clips: AnimationClip[];
}

export type AnimatedShape = ShapeData & { [ANIMATION_KEY]?: ShapeAnimation };

/** Property values at one instant. */
export type AnimValues = Record<AnimProp, number>;

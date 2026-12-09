export {
	applyPreset,
	type ClipTiming,
	clearAnimation,
	moveClipOrder,
	type PresetOptions,
	setClipTiming,
} from "./animation-ops.js";
export {
	type AnimationApi,
	animationService,
	createAnimationApi,
	type DeckApi,
	getAnimationApi,
} from "./animation-service.js";
export { DeckTransport, type DeckTransportState } from "./deck-player.js";
export {
	buildDeckTimeline,
	type DeckClip,
	type DeckPosition,
	type DeckSlide,
	type DeckStep,
	type DeckTimeline,
	deckPositionAt,
	deckSlides,
} from "./deck-timeline.js";
export { type PlayPosition, toRenderOverrides, valuesAt } from "./overrides.js";
export { AnimationPlayer, type PlayerMode, type PlayerState } from "./player.js";
export {
	ANIMATION_PLUGIN_ID,
	type AnimationPluginOptions,
	createAnimationPlugin,
} from "./plugin.js";
export {
	type AnimationPreset,
	BUILTIN_PRESETS,
	DIRECTIONS,
	PresetRegistry,
	type SlideDirection,
} from "./presets.js";
export { combineValues, cubicBezier, ease, sampleClip, sampleTrack } from "./sample.js";
export {
	buildSceneTimeline,
	buildSlideTimeline,
	defaultIsSlide,
	type IsSlide,
	PAGE_SCENE_ID,
	type ScheduledClip,
	type SlideTimeline,
	sceneClips,
	sceneIdOf,
	slideClips,
	slideOf,
} from "./timeline.js";
export {
	ANIM_PROPS,
	ANIMATION_KEY,
	type AnimatedShape,
	type AnimationClip,
	type AnimProp,
	type AnimValues,
	type ClipKind,
	type ClipStart,
	type CubicBezier,
	type EaseName,
	type Keyframe,
	NEUTRAL,
	type ShapeAnimation,
	type StepTrigger,
} from "./types.js";
export { MAX_CLIP_MS, MAX_CLIPS_PER_SHAPE, MAX_KEYS_PER_TRACK, readAnimation } from "./validate.js";

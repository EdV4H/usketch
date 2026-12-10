---
"@edv4h/usketch-plugin-animation": minor
"@edv4h/usketch-shared": minor
"@edv4h/usketch-core": minor
"@edv4h/usketch-canvas-engine": minor
"@edv4h/usketch-dom-renderer": minor
"@edv4h/usketch-plugin-presentation": minor
---

Keyframe animation for presentations. New `@edv4h/usketch-plugin-animation`: give shapes inside a slide (frame) entrance / emphasis / exit effects from presets (fade, slide, pop, pulse, shake, spin…) with start "on click / with previous / after previous", duration and delay. Data is stored per shape under `x-animation` (keyframe tracks for dx, dy, rotate, scale, opacity, ordered within the slide by a fractional index). While presenting, → plays the next step; editing shows step badges, a per-slide order panel and a preview in the HUD, and a side-panel timeline of the whole presentation (slides, camera moves, each shape's clips, ▼ click points) that scrubs, plays through and lets you drag a clip's delay and length. Camera shapes (a box of a fixed aspect ratio) turn a page into one timeline whose stops are the cameras; the presentation walks them instead of frames.

Core adds two optional seams: `ctx.renderOverrides` (`RenderOverrideRegistry`, render-only per-shape patches / hidden / opacity / scale that never touch the store; applied by the canvas after sorting, opacity and scale drawn by the DOM renderer's wrapper) and `slideStepService` (a plugin can add steps to a slide; the presentation plugin counts them and calls `showStep` as it navigates; a provider may also hand the presentation its own stops to walk — `slides()` — and a fit padding per stop). `SlideNavigator` gets matching `listSlides` / `getFitPadding` options.

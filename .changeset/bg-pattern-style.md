---
"@edv4h/usketch-shared": minor
"@edv4h/usketch-plugin-bg-grid": minor
"@edv4h/usketch-plugin-bg-dots": minor
---

Background patterns: shared geometry and a host-settable look.

- shared: `rotatedPatternFrame` (moved from bg-grid's internal `rotatedGridFrame`) and `flatPatternOffset` place a world-anchored repeating pattern in a `fixed` layer under camera rotation and 3D overscan, so other background layers can reuse them. `BgStyle` / `resolveBgStyle` describe a pattern's color and opacity.
- bg-grid / bg-dots: `createGridBgPlugin({ style })` / `createDotsBgPlugin({ style })` set the default line / dot color and opacity, and the `bg:set-style` event changes it at runtime (fields left out, or `{}`, go back to the default). Region exports use the current look. The built-in look is unchanged.

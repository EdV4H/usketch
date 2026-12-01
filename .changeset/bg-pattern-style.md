---
"@edv4h/usketch-shared": minor
"@edv4h/usketch-plugin-bg-grid": minor
"@edv4h/usketch-plugin-bg-dots": minor
---

Background patterns: shared geometry and a host-settable look.

- shared: `rotatedPatternFrame` (moved from bg-grid's internal `rotatedGridFrame`) and `flatPatternOffset` place a world-anchored repeating pattern in a `fixed` layer under camera rotation and 3D overscan, so other background layers can reuse them. `BgStyle` / `BgStylePatch` / `resolveBgStyle` / `mergeBgStyle` / `bgStylePatchTargets` / `isBgColor` describe a pattern's color and opacity.
- bg-grid / bg-dots: `createGridBgPlugin({ style })` / `createDotsBgPlugin({ style })` set the default line / dot color and opacity. At runtime the `bg:set-style` event or the typed services `gridBgService` / `dotsBgService` (`getStyle` / `setStyle`) change it: a value sets a field, `null` puts it back to the default, a missing field is kept, and `target: "grid" | "dots"` limits the event to one pattern. Region exports use the current look. The built-in look is unchanged.
- bg-grid / bg-dots: visibility, overscan and style are now kept per plugin instance instead of module-wide, so two boards on one page no longer share them.
- bg-dots: the dots now follow camera rotation and extend past the screen in 3D (`view3dOverscan`), like the grid.

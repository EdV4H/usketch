---
"@edv4h/usketch-plugin-bg-layer": minor
---

New plugin: a board backdrop layer under the grid. `createBgLayerPlugin({ source, kinds })` draws whatever backdrop the host's `source` returns (`{ kind, params, anchor: "world" | "screen", dim, dimColor }`): built-in `color` and `image` kinds (image: world tiles, or screen wallpaper with tile / cover / contain; src through `image.resolveSrc` and limited to http(s) / blob / data:image), plus any kinds the host registers for its own patterns and effects. World backdrops follow the camera (rotation, 3D tilt and overscan via `BackdropPatternBox`); screen backdrops stay put. Region exports include the backdrop and its dim veil (images only as data: URLs, or through `image.resolveExportSrc`). `bgLayerService` exposes `getSpec`, `kindIds`, `registerKind`, `refresh` and `setPaused`; kinds also get `paused` (host or hidden page) and `reducedMotion`.

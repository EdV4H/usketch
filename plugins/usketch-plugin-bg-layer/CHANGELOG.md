# @edv4h/usketch-plugin-bg-layer

## 0.1.1

### Patch Changes

- Updated dependencies [8ddb6c1]
  - @edv4h/usketch-shared@4.36.0

## 0.1.0

### Minor Changes

- e1e5417: New plugin: a board backdrop layer under the grid. `createBgLayerPlugin({ source, kinds })` draws whatever backdrop the host's `source` returns (`{ kind, params, anchor: "world" | "screen", dim, dimColor }`): built-in `color` and `image` kinds (image: world tiles, or screen wallpaper with tile / cover / contain; src through `image.resolveSrc` and limited to http(s) / blob / data:image), plus any kinds the host registers for its own patterns and effects. World backdrops follow the camera (rotation, 3D tilt and overscan via `BackdropPatternBox`); screen backdrops stay put. Region exports include the backdrop and its dim veil (images only as data: URLs, or through `image.resolveExportSrc`). `bgLayerService` exposes `getSpec`, `kindIds`, `registerKind`, `refresh` and `setPaused`; kinds also get `paused` (host or hidden page) and `reducedMotion`.

### Patch Changes

- Updated dependencies [ecf7938]
- Updated dependencies [96cc840]
  - @edv4h/usketch-shared@4.35.0

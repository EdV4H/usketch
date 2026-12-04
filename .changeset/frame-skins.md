---
"@edv4h/usketch-plugin-shape-frame": minor
---

Frame skins: decorate a frame's edges and corners with SVG / image pieces or render functions (like a 9-slice border). Hosts and plugins register named skins (`createFramePlugin({ skins })` or `getFrameSkinApi(services).registerSkin`); a frame stores only `frameSkin: { id, scale? }` and the HUD picks the skin and its scale. The skin gives one corner and one edge, turned into place for the other positions, with per-position overrides; edges stretch, repeat or round per skin (default round). Also fixes the frame's picture in the GPU 3D view being shifted up by the title bar's height.

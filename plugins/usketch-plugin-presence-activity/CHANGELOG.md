# @edv4h/usketch-plugin-presence-activity

## 0.5.3

### Patch Changes

- Updated dependencies [8ddb6c1]
  - @edv4h/usketch-shared@4.36.0
  - @edv4h/usketch-sync@1.8.2

## 0.5.2

### Patch Changes

- Updated dependencies [ecf7938]
- Updated dependencies [96cc840]
  - @edv4h/usketch-shared@4.35.0
  - @edv4h/usketch-sync@1.8.1

## 0.5.1

### Patch Changes

- Updated dependencies [d167557]
  - @edv4h/usketch-presence-motion@0.1.1

## 0.5.0

### Minor Changes

- ae93f2a: New package `@edv4h/usketch-presence-motion`: the `activity.motion` format and its playback (moved out of presence-activity), plus the sender side that used to live only in the MCP server: `buildMotion`, `visitShapes`, `motionStopTimes`, `motionFinalCursor` and `boxCenter`, with configurable hop and tour lengths. It has no dependencies, so a server-side agent can publish a cursor tour without pulling in the editor. `motionStopTimes` gives when the cursor reaches each stop, so a sender can make each change as the cursor gets there.
  
  presence-activity depends on it and re-exports all of it, so its API only grows. The MCP server's old `MAX_MOTION_MS` (2400 ms tour cap) is `DEFAULT_MOTION_TOUR_MS`; `MAX_MOTION_MS` stays the receivers' 60 s limit, and tours are capped to it.

### Patch Changes

- Updated dependencies [ae93f2a]
  - @edv4h/usketch-presence-motion@0.1.0

## 0.4.18

### Patch Changes

- Updated dependencies [546c8b8]
  - @edv4h/usketch-shared@4.34.0
  - @edv4h/usketch-sync@1.8.0

## 0.4.17

### Patch Changes

- Updated dependencies [1b665c3]
- Updated dependencies [bf7d536]
  - @edv4h/usketch-shared@4.33.0
  - @edv4h/usketch-sync@1.7.0

## 0.4.16

### Patch Changes

- Updated dependencies [61ee9e6]
- Updated dependencies [92170c5]
- Updated dependencies [c948cc4]
- Updated dependencies [56a137e]
  - @edv4h/usketch-shared@4.32.0
  - @edv4h/usketch-sync@1.6.0

## 0.4.15

### Patch Changes

- Updated dependencies [5dc7d1b]
- Updated dependencies [8d13a3a]
- Updated dependencies [9aa4ddb]
- Updated dependencies [ba2c89c]
  - @edv4h/usketch-shared@4.31.0

## 0.4.14

### Patch Changes

- Updated dependencies [3566290]
  - @edv4h/usketch-shared@4.30.0

## 0.4.13

### Patch Changes

- Updated dependencies [66e8499]
  - @edv4h/usketch-shared@4.29.0

## 0.4.12

### Patch Changes

- Updated dependencies [3d0a677]
  - @edv4h/usketch-shared@4.28.0

## 0.4.11

### Patch Changes

- Updated dependencies [ee82044]
- Updated dependencies [98df25b]
- Updated dependencies [e2d6d5e]
  - @edv4h/usketch-shared@4.27.0

## 0.4.10

### Patch Changes

- Updated dependencies [db5c6f9]
  - @edv4h/usketch-shared@4.26.0

## 0.4.9

### Patch Changes

- b86508c: 層が 3D 表示での見え方を宣言できるようにし、描画距離をコアの状態にしました（3D 標準対応 P2a、#1466）。絵は変わりません。
  
  - **shared**: `Layer.view3d`（`tilt` / `depth` / `screen` / `hidden`、型 `LayerView3d`）と `SelectionForeground.view3d` を追加。`View3dState.drawDistance`、`view3dOverscanPx`、`LayerRenderContext.view3dOverscan` を追加
  - **canvas-engine**: 層の wrapper に `data-view3d` を付け、3D 表示中は背景を奥まで敷く幅（オーバースキャン）を `view3dOverscan` で各層に渡します。カメラの高さが毎フレーム変わっても、この値が変わらなければ層を描き直しません
  - **mode7**: 描画距離をコアの状態に置きます。`view3d` を宣言した層も傾けます（`tiltLayerIds` を渡したときはその一覧のまま）。`hidden` を宣言した層は 3D の間は出しません
  - **bg-grid / elevation**: オーバースキャンを `view3dOverscan` から読みます（`bg-grid:set-overscan` イベントも次のメジャーまで読みます）
  - **各プラグイン**: Mode 7 が既定で傾けていた層に `view3d` を宣言しました（崖・3D Shape・キャラは `depth`）
- Updated dependencies [4a0ff52]
- Updated dependencies [8ff6829]
- Updated dependencies [1884f5a]
- Updated dependencies [2f8aab7]
- Updated dependencies [1db8c0c]
- Updated dependencies [34232b1]
- Updated dependencies [458decc]
- Updated dependencies [b86508c]
- Updated dependencies [77babb1]
- Updated dependencies [572a76b]
- Updated dependencies [3c434bc]
- Updated dependencies [4846cdc]
- Updated dependencies [7b1ec3c]
- Updated dependencies [cf04198]
- Updated dependencies [5916c16]
- Updated dependencies [b41ea96]
- Updated dependencies [d0635ab]
  - @edv4h/usketch-shared@4.25.0
  - @edv4h/usketch-sync@1.5.0

## 0.4.8

### Patch Changes

- Updated dependencies [b16cfe8]
- Updated dependencies [d81aad4]
- Updated dependencies [eb20881]
- Updated dependencies [fff9073]
  - @edv4h/usketch-shared@4.24.0
  - @edv4h/usketch-sync@1.4.0

## 0.4.7

### Patch Changes

- Updated dependencies [55459fd]
  - @edv4h/usketch-shared@4.23.0

## 0.4.6

### Patch Changes

- Updated dependencies [9ffa649]
  - @edv4h/usketch-shared@4.22.0

## 0.4.5

### Patch Changes

- Updated dependencies [abc7f44]
  - @edv4h/usketch-shared@4.21.0

## 0.4.4

### Patch Changes

- Updated dependencies [df6edda]
  - @edv4h/usketch-shared@4.20.0

## 0.4.3

### Patch Changes

- 947dbcb: 参加者アクティビティのオーバーレイが、カーソル移動など `activity` / `user` 以外の awareness 変化（自分のカーソル移動も含む）のたびに描き直していたのをやめた。リモート参加者の `activity`・名前・色が変わったときと、参加者が抜けたときだけ描き直す。

## 0.4.2

### Patch Changes

- Updated dependencies [2fa13a5]
- Updated dependencies [2fe644e]
  - @edv4h/usketch-shared@4.19.0

## 0.4.1

### Patch Changes

- Updated dependencies [1962032]
- Updated dependencies [8cb3482]
  - @edv4h/usketch-shared@4.18.0

## 0.4.0

### Minor Changes

- 0fcae40: feat(presence-activity): awareness の `activity` に `motion`（キーフレーム列）を追加し、「カーソルが図形 A へ移動して選択し、B へ移動して編集する」といった連続した動きを 1 つの値で表せるようにした。カーソルと矩形選択はキーフレーム間を補間、`moves` で図形の移動をゴースト（移動前→移動後）として再生、`shapeIds` / `action` は次のキーフレームまで保持する。受け手は自分の時計で再生し（ピア間の時刻同期は不要）、最後のフレームを `activity` が消えるまで保持する。`prefers-reduced-motion` では最終フレームを即表示。純関数 `sampleMotion` / `normalizeMotion` / `motionDuration` と `createMotionClock` を公開し、`style.cursor` / `style.ghost` で再生中カーソルとゴーストの見た目を変えられる。`motion` を解釈しない旧クライアントは従来の `shapeIds` / `action`（最終状態）を表示する。

## 0.3.6

### Patch Changes

- Updated dependencies [dc5d8d1]
  - @edv4h/usketch-shared@4.17.0

## 0.3.5

### Patch Changes

- Updated dependencies [bfba838]
  - @edv4h/usketch-shared@4.16.0

## 0.3.4

### Patch Changes

- Updated dependencies [38ca865]
- Updated dependencies [b71dd10]
  - @edv4h/usketch-shared@4.15.0

## 0.3.3

### Patch Changes

- f4b7387: Keep overlays aligned under camera rotation.
  - shared / canvas-engine: new `Layer.worldOverlay` for fixed layers that draw
    world-anchored things in screen px. Under rotation the canvas turns such a layer
    with the world (about the world origin on screen) and renders it with an
    unrotated viewport, so existing `zoom·w + (x, y)` math stays correct unchanged.
    Helpers: `unrotatedViewport`, `screenToOverlay`, `overlayFrameStyle`. The
    selection foreground is a world overlay by default
    (`SelectionForeground.worldOverlay`).
  - tool-helpers: resize/rotation handle hit tests compare in the same overlay frame,
    so handles can be grabbed where they're drawn.
  - bg-grid: the grid turns with the camera (a diagonal-sized square rotated about
    the screen center, phased onto world multiples).
  - snap, presence-activity, tool-vim, shape-freedraw, shape-connector,
    sync-ywebsocket, comments, shape-frame: their board-anchored overlays opt into
    `worldOverlay`; snap's visible-candidate area is rotation-aware.

- Updated dependencies [fa69bfb]
- Updated dependencies [f4b7387]
  - @edv4h/usketch-shared@4.14.0

## 0.3.2

### Patch Changes

- Updated dependencies [85b766e]
  - @edv4h/usketch-shared@4.13.0

## 0.3.1

### Patch Changes

- Updated dependencies [102a284]
  - @edv4h/usketch-shared@4.12.0

## 0.3.0

### Minor Changes

- b47ae59: feat(presence): let the host customize the activity indicators (#960)

  `createPresenceActivityPlugin` now takes an optional `style` — the integrating app
  can restyle the selection/edit indicators without forking the plugin:
  - `outline` (strokeWidth / padding / radius / opacity / pulse),
  - `marquee` (fillOpacity / strokeWidth / dash),
  - `badge` (enabled / editingSuffix / fontSize / fontWeight),
  - `aiParticipant` (label / color of the local in-app AI participant),
  - `renderParticipant(participant, viewport)` — a full escape hatch returning custom
    SVG (or `null` to draw nothing).

  Everything merges over the defaults, so omitting `style` keeps the stock look.
  Exports `PresenceActivityStyle`, `PresenceParticipant`, `ResolvedActivityStyle`,
  `DEFAULT_ACTIVITY_STYLE`, and `resolveActivityStyle`.

## 0.2.0

### Minor Changes

- dcd49a4: feat(presence): show the in-app AI agent's edits as a participant (#960)

  The ⌘K AI agent writes shapes server-side and has no awareness presence of its own,
  so the plugin now mirrors its `ai:response` (the shapes it placed) into a local
  `aiActivityStore` and draws them as a synthetic "AI 🤖" participant on the initiating
  tab — the same outline/badge/pulse used for remote participants. Cleared after a
  short hold, or immediately on `ai:status: "error"`. Exposes `aiActivityStore` for
  hosts that want to drive it directly.

- 44a679e: feat(presence): show every participant's live selection on the canvas (#960, foundation)

  Adds a general multiplayer "activity" presence channel so you can see what other
  participants are selecting/editing — the foundation for making AI edits feel
  collaborative.
  - New `@edv4h/usketch-plugin-presence-activity`: a canvas overlay that reads the
    Yjs awareness `activity` field (`{ shapeIds?, marquee?, action }`) for every
    remote participant and outlines their selected/edited shapes in the participant's
    presence color, with a name badge and an "editing" pulse. It's actor-agnostic —
    humans and the AI participant are drawn identically (the AI is just a participant
    whose `user.name` is "AI"); no `kind`/`isAi` discriminator.
  - `presence-cursor` now publishes the local selection to that `activity` field, so
    remote selection — previously never rendered — is visible to everyone.

  Cursors and the Members list already came free from `presence-cursor` /
  `presence-store`; this only adds the selection/edit outlines. Drivers that make the
  AI a participant (MCP client, in-app AI agent) build on this in follow-ups.

### Patch Changes

- Updated dependencies [06f3ef8]
  - @edv4h/usketch-sync@1.3.0

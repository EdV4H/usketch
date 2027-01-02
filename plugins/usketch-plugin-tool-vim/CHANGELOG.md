# @edv4h/usketch-plugin-tool-vim

## 0.1.41

### Patch Changes

- Updated dependencies [75943aa]
  - @edv4h/usketch-store@3.16.3
  - @edv4h/usketch-tool-helpers@0.10.5

## 0.1.40

### Patch Changes

- Updated dependencies [8ddb6c1]
- Updated dependencies [8ddb6c1]
  - @edv4h/usketch-core@3.0.0
  - @edv4h/usketch-shared@4.36.0
  - @edv4h/usketch-store@3.16.2
  - @edv4h/usketch-tool-helpers@0.10.4

## 0.1.39

### Patch Changes

- Updated dependencies [628fb0c]
  - @edv4h/usketch-tool-helpers@0.10.3

## 0.1.38

### Patch Changes

- Updated dependencies [ecf7938]
- Updated dependencies [96cc840]
  - @edv4h/usketch-shared@4.35.0
  - @edv4h/usketch-core@2.9.3
  - @edv4h/usketch-store@3.16.1
  - @edv4h/usketch-tool-helpers@0.10.2

## 0.1.37

### Patch Changes

- Updated dependencies [546c8b8]
  - @edv4h/usketch-shared@4.34.0
  - @edv4h/usketch-store@3.16.0
  - @edv4h/usketch-core@2.9.2
  - @edv4h/usketch-tool-helpers@0.10.1

## 0.1.36

### Patch Changes

- Updated dependencies [1b665c3]
  - @edv4h/usketch-shared@4.33.0
  - @edv4h/usketch-tool-helpers@0.10.0
  - @edv4h/usketch-core@2.9.1
  - @edv4h/usketch-store@3.15.1

## 0.1.35

### Patch Changes

- Updated dependencies [61ee9e6]
- Updated dependencies [56a137e]
  - @edv4h/usketch-shared@4.32.0
  - @edv4h/usketch-core@2.9.0
  - @edv4h/usketch-store@3.15.0
  - @edv4h/usketch-tool-helpers@0.9.1

## 0.1.34

### Patch Changes

- Updated dependencies [5dc7d1b]
- Updated dependencies [8d13a3a]
- Updated dependencies [9aa4ddb]
- Updated dependencies [ba2c89c]
  - @edv4h/usketch-shared@4.31.0
  - @edv4h/usketch-store@3.14.0
  - @edv4h/usketch-tool-helpers@0.9.0
  - @edv4h/usketch-core@2.8.1

## 0.1.33

### Patch Changes

- Updated dependencies [3566290]
  - @edv4h/usketch-shared@4.30.0
  - @edv4h/usketch-core@2.8.0
  - @edv4h/usketch-store@3.13.2
  - @edv4h/usketch-tool-helpers@0.8.13

## 0.1.32

### Patch Changes

- Updated dependencies [66e8499]
  - @edv4h/usketch-shared@4.29.0
  - @edv4h/usketch-core@2.7.0
  - @edv4h/usketch-store@3.13.1
  - @edv4h/usketch-tool-helpers@0.8.12

## 0.1.31

### Patch Changes

- Updated dependencies [3d0a677]
  - @edv4h/usketch-shared@4.28.0
  - @edv4h/usketch-store@3.13.0
  - @edv4h/usketch-core@2.6.3
  - @edv4h/usketch-tool-helpers@0.8.11

## 0.1.30

### Patch Changes

- Updated dependencies [ee82044]
- Updated dependencies [98df25b]
- Updated dependencies [e2d6d5e]
  - @edv4h/usketch-shared@4.27.0
  - @edv4h/usketch-core@2.6.2
  - @edv4h/usketch-store@3.12.2
  - @edv4h/usketch-tool-helpers@0.8.10

## 0.1.29

### Patch Changes

- Updated dependencies [db5c6f9]
  - @edv4h/usketch-shared@4.26.0
  - @edv4h/usketch-core@2.6.1
  - @edv4h/usketch-store@3.12.1
  - @edv4h/usketch-tool-helpers@0.8.9

## 0.1.28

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
- Updated dependencies [4846cdc]
- Updated dependencies [7b1ec3c]
- Updated dependencies [cf04198]
- Updated dependencies [5916c16]
- Updated dependencies [b41ea96]
- Updated dependencies [d0635ab]
  - @edv4h/usketch-shared@4.25.0
  - @edv4h/usketch-core@2.6.0
  - @edv4h/usketch-store@3.12.0
  - @edv4h/usketch-tool-helpers@0.8.8

## 0.1.27

### Patch Changes

- Updated dependencies [b16cfe8]
- Updated dependencies [d81aad4]
- Updated dependencies [5adf284]
  - @edv4h/usketch-shared@4.24.0
  - @edv4h/usketch-core@2.5.0
  - @edv4h/usketch-store@3.11.6
  - @edv4h/usketch-tool-helpers@0.8.7

## 0.1.26

### Patch Changes

- Updated dependencies [55459fd]
  - @edv4h/usketch-shared@4.23.0
  - @edv4h/usketch-core@2.4.13
  - @edv4h/usketch-store@3.11.5
  - @edv4h/usketch-tool-helpers@0.8.6

## 0.1.25

### Patch Changes

- Updated dependencies [9ffa649]
  - @edv4h/usketch-shared@4.22.0
  - @edv4h/usketch-core@2.4.12
  - @edv4h/usketch-store@3.11.4
  - @edv4h/usketch-tool-helpers@0.8.5

## 0.1.24

### Patch Changes

- Updated dependencies [abc7f44]
  - @edv4h/usketch-shared@4.21.0
  - @edv4h/usketch-core@2.4.11
  - @edv4h/usketch-store@3.11.3
  - @edv4h/usketch-tool-helpers@0.8.4

## 0.1.23

### Patch Changes

- Updated dependencies [df6edda]
  - @edv4h/usketch-shared@4.20.0
  - @edv4h/usketch-core@2.4.10
  - @edv4h/usketch-store@3.11.2
  - @edv4h/usketch-tool-helpers@0.8.3

## 0.1.22

### Patch Changes

- Updated dependencies [5f28265]
- Updated dependencies [ca67108]
  - @edv4h/usketch-tool-helpers@0.8.2
  - @edv4h/usketch-store@3.11.1

## 0.1.21

### Patch Changes

- Updated dependencies [33a4ef2]
- Updated dependencies [157cce0]
- Updated dependencies [e51e673]
  - @edv4h/usketch-store@3.11.0
  - @edv4h/usketch-tool-helpers@0.8.1

## 0.1.20

### Patch Changes

- Updated dependencies [2fa13a5]
- Updated dependencies [2fe644e]
- Updated dependencies [6f3ef3b]
- Updated dependencies [9b3a0a1]
  - @edv4h/usketch-shared@4.19.0
  - @edv4h/usketch-tool-helpers@0.8.0
  - @edv4h/usketch-store@3.10.0
  - @edv4h/usketch-core@2.4.9

## 0.1.19

### Patch Changes

- Updated dependencies [1962032]
- Updated dependencies [8cb3482]
  - @edv4h/usketch-shared@4.18.0
  - @edv4h/usketch-core@2.4.8
  - @edv4h/usketch-store@3.9.2
  - @edv4h/usketch-tool-helpers@0.7.10

## 0.1.18

### Patch Changes

- Updated dependencies [dc5d8d1]
  - @edv4h/usketch-shared@4.17.0
  - @edv4h/usketch-core@2.4.7
  - @edv4h/usketch-store@3.9.1
  - @edv4h/usketch-tool-helpers@0.7.9

## 0.1.17

### Patch Changes

- Updated dependencies [bfba838]
  - @edv4h/usketch-shared@4.16.0
  - @edv4h/usketch-store@3.9.0
  - @edv4h/usketch-core@2.4.6
  - @edv4h/usketch-tool-helpers@0.7.8

## 0.1.16

### Patch Changes

- Updated dependencies [38ca865]
- Updated dependencies [b71dd10]
  - @edv4h/usketch-shared@4.15.0
  - @edv4h/usketch-core@2.4.5
  - @edv4h/usketch-store@3.8.1
  - @edv4h/usketch-tool-helpers@0.7.7

## 0.1.15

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
  - @edv4h/usketch-store@3.8.0
  - @edv4h/usketch-tool-helpers@0.7.6
  - @edv4h/usketch-core@2.4.4

## 0.1.14

### Patch Changes

- Updated dependencies [1854e30]
  - @edv4h/usketch-store@3.7.0
  - @edv4h/usketch-tool-helpers@0.7.5

## 0.1.13

### Patch Changes

- Updated dependencies [85b766e]
  - @edv4h/usketch-shared@4.13.0
  - @edv4h/usketch-store@3.6.0
  - @edv4h/usketch-core@2.4.3
  - @edv4h/usketch-tool-helpers@0.7.4

## 0.1.12

### Patch Changes

- Updated dependencies [102a284]
  - @edv4h/usketch-shared@4.12.0
  - @edv4h/usketch-core@2.4.2
  - @edv4h/usketch-store@3.5.4
  - @edv4h/usketch-tool-helpers@0.7.3

## 0.1.11

### Patch Changes

- Updated dependencies [5e301c0]
  - @edv4h/usketch-shared@4.11.0
  - @edv4h/usketch-core@2.4.1
  - @edv4h/usketch-store@3.5.3
  - @edv4h/usketch-tool-helpers@0.7.2

## 0.1.10

### Patch Changes

- Updated dependencies [9747462]
  - @edv4h/usketch-shared@4.10.0
  - @edv4h/usketch-core@2.4.0
  - @edv4h/usketch-store@3.5.2
  - @edv4h/usketch-tool-helpers@0.7.1

## 0.1.9

### Patch Changes

- Updated dependencies [bba174a]
  - @edv4h/usketch-tool-helpers@0.7.0
  - @edv4h/usketch-shared@4.9.0
  - @edv4h/usketch-core@2.3.2
  - @edv4h/usketch-store@3.5.1

## 0.1.8

### Patch Changes

- Updated dependencies [1a489de]
  - @edv4h/usketch-tool-helpers@0.6.3

## 0.1.7

### Patch Changes

- 6c6702b: ロジック起点のビューポート移動（ズーム変更・特定位置へのジャンプ・zoom-to-fit）をスムーズにアニメーションさせ、デフォルト ON にした。連続的なインタラクション（ホイールズーム・ドラッグパン・ミニマップドラッグ）は従来どおり即時。
  - store: `animateViewportTo(target, opts?)` を追加（rAF による eased 補間、`prefers-reduced-motion`・rAF 不在・無効時は即時フォールバック、割り込みは即時系メソッドが cancel）。`fitToBounds` は既定でアニメ化。`createBoardStore({ viewportAnimation })` と `setViewportAnimation` / `getViewportAnimation` で enabled/duration/easing を調整可能（既定: 有効・350ms・ease-in-out-cubic）。
  - shared: 各プラグインが個別実装していたジャンプ計算を共通 helper `centerOnWorld` / `zoomBy` / `zoomToLevel` / `fitContent` / `screenCenterWorld` / `getScreenSize` に集約（すべて既定でアニメ）。
  - keyboard-shortcuts / tool-vim / whistle / follow-me / debug-hud を共通 helper に移行。follow-me は追従の応答性のため短めのアニメ（180ms）。

- Updated dependencies [6c6702b]
  - @edv4h/usketch-shared@4.8.0
  - @edv4h/usketch-store@3.5.0
  - @edv4h/usketch-core@2.3.1
  - @edv4h/usketch-tool-helpers@0.6.2

## 0.1.6

### Patch Changes

- Updated dependencies [359d732]
  - @edv4h/usketch-shared@4.7.0
  - @edv4h/usketch-core@2.3.0
  - @edv4h/usketch-store@3.4.1
  - @edv4h/usketch-tool-helpers@0.6.1

## 0.1.5

### Patch Changes

- Updated dependencies [a2cf227]
- Updated dependencies [759e7be]
- Updated dependencies [4764580]
  - @edv4h/usketch-shared@4.6.0
  - @edv4h/usketch-core@2.2.0
  - @edv4h/usketch-store@3.4.0
  - @edv4h/usketch-tool-helpers@0.6.0

## 0.1.4

### Patch Changes

- Updated dependencies [8c1df08]
- Updated dependencies [51216e7]
- Updated dependencies [1b75eb1]
- Updated dependencies [c7ff8d9]
  - @edv4h/usketch-shared@4.5.0
  - @edv4h/usketch-core@2.1.0
  - @edv4h/usketch-store@3.3.1
  - @edv4h/usketch-tool-helpers@0.5.2

## 0.1.3

### Patch Changes

- Updated dependencies [a7b3e78]
  - @edv4h/usketch-shared@4.4.0
  - @edv4h/usketch-store@3.3.0
  - @edv4h/usketch-core@2.0.5
  - @edv4h/usketch-tool-helpers@0.5.1

## 0.1.2

### Patch Changes

- Updated dependencies [05b6e0b]
  - @edv4h/usketch-shared@4.3.0
  - @edv4h/usketch-tool-helpers@0.5.0
  - @edv4h/usketch-store@3.2.0
  - @edv4h/usketch-core@2.0.4

## 0.1.1

### Patch Changes

- Updated dependencies [8d341b3]
  - @edv4h/usketch-shared@4.2.0
  - @edv4h/usketch-tool-helpers@0.4.0
  - @edv4h/usketch-store@3.1.0
  - @edv4h/usketch-core@2.0.3

## 0.1.0

### Minor Changes

- 71a01cf: Vim 操作を提供する新ツールプラグインを追加。XState 5 のステートマシンで
  `normal` / `insert` / `visual` / `command` モードを管理する。
  - normal: `hjkl` カーソル移動（回数指定可）、`HJKL` 画角移動、`x/d` 削除、`y/p` ヤンク/貼付、
    `u`/`Ctrl+r` undo/redo、`+/-` ズーム、`zz` 中央寄せ、`gg/G` ジャンプ、`m{a-z}`/`` `{a-z} `` マーク、`?` ヘルプ
  - insert: 文字列入力で `shapeMap`（明示）+ shape レジストリ（自動補完）から候補を絞り込み、
    カーソル位置にゴースト表示。`Tab` 候補切替 / `Enter` 追加
  - visual: 入った瞬間に最近傍 shape を選択。`hjkl` で方向最近傍へ選択を移動。`V` で複数選択
  - command: `:q` `:tool <id>` `:set bg=...` `:zoom <n>` `:export <fmt>` `:help`

  ステータスライン・カーソル・候補・which-key ヘルプ・`:help` 全画面ヘルプはすべてプラグインが
  自前のレイヤーとして描画する。設定は Zod スキーマで検証され、`createVimToolPlugin(config)` に
  部分指定できる。

  デモアプリ（apps/web）では通常のホワイトボード編集を Vim 操作前提とし、vim を既定ツールに、
  従来のツールバー等の chrome を非表示にする（UI はプラグインのレイヤーが担う）。

  その他:
  - `f` で hop（ラベルジャンプ）: 各 shape にラベルを表示し、入力でカーソルを一気にジャンプ
    （shape 多数時は自動で2文字ラベル）
  - `M` / `:center` でカーソルを画面中央へ移動
  - `HJKL` の画角移動時、論理カーソルが追従して画面上の位置を保つ
  - 開発者拡張: 第2引数 `extensions` で独自 ex コマンド（`commands`）とキーバインド（`bindings`）を
    登録できる。ハンドラには store/cursor/mode を操作する `VimApi` が渡る。

### Patch Changes

- 3681fa1: ステータスラインに `data-testid="vim-status-line"` を付与（E2E から Vim-first の状態を検証できるように）。

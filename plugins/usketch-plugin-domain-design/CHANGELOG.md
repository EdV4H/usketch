# @edv4h/usketch-plugin-domain-design

## 1.1.39

### Patch Changes

- Updated dependencies [75943aa]
- Updated dependencies [603f984]
  - @edv4h/usketch-store@3.16.3
  - @edv4h/usketch-shape-utils@2.5.2

## 1.1.38

### Patch Changes

- Updated dependencies [8ddb6c1]
- Updated dependencies [8ddb6c1]
  - @edv4h/usketch-core@3.0.0
  - @edv4h/usketch-shared@4.36.0
  - @edv4h/usketch-canvas-engine@1.8.10
  - @edv4h/usketch-store@3.16.2
  - @edv4h/usketch-connector-anchor@0.6.1
  - @edv4h/usketch-shape-utils@2.5.1

## 1.1.37

### Patch Changes

- Updated dependencies [1dce01c]
  - @edv4h/usketch-shape-utils@2.5.0

## 1.1.36

### Patch Changes

- Updated dependencies [ecf7938]
- Updated dependencies [96cc840]
- Updated dependencies [82320fe]
  - @edv4h/usketch-shared@4.35.0
  - @edv4h/usketch-connector-anchor@0.6.0
  - @edv4h/usketch-canvas-engine@1.8.9
  - @edv4h/usketch-core@2.9.3
  - @edv4h/usketch-store@3.16.1
  - @edv4h/usketch-shape-utils@2.4.16

## 1.1.35

### Patch Changes

- Updated dependencies [546c8b8]
  - @edv4h/usketch-shared@4.34.0
  - @edv4h/usketch-store@3.16.0
  - @edv4h/usketch-canvas-engine@1.8.8
  - @edv4h/usketch-core@2.9.2
  - @edv4h/usketch-connector-anchor@0.5.16
  - @edv4h/usketch-shape-utils@2.4.15

## 1.1.34

### Patch Changes

- Updated dependencies [1b665c3]
  - @edv4h/usketch-shared@4.33.0
  - @edv4h/usketch-canvas-engine@1.8.7
  - @edv4h/usketch-core@2.9.1
  - @edv4h/usketch-store@3.15.1
  - @edv4h/usketch-connector-anchor@0.5.15
  - @edv4h/usketch-shape-utils@2.4.14

## 1.1.33

### Patch Changes

- 56a137e: 読み取り専用のページ（見るだけの人）を足した。
  
  - `BoardStore` に `isReadOnly` / `setReadOnly` / `applyExternal`（任意）。読み取り専用のあいだ、閲覧者自身の Shape の追加・変更・削除は止まり、同期で届く他の人の変更と保存したものの読み込みだけが `applyExternal(store, fn)` で通る。読むときは `isReadOnly(store)`。
  - `createApp` は `page.edit` が無いと読み取り専用で開き、権限が変わったら追う（`readOnly: true` で権限に関係なく読み取り専用にもできる。そのとき `app.permissions` も `page.edit` を不可と答える）。
  - `ToolDefinition.readOnlySafe`: 読み取り専用のページでも使えるツール（select・pan・laser・spotlight・reactions・effect-ripple・spatial-chat）。それ以外のツールには切り替わらず、HUD のツール欄にも出ない（`isToolUsable(store, tool)`）。
  - 選択ツールは読み取り専用では選ぶだけ（移動・リサイズ・回転・他のプラグインのハンドルを出さない）。
  - 同期（sync-localstorage-yjs / sync-ywebsocket）は doc からストアへ入れるときに `applyExternal` を使う。
  - ページを変える HUD の操作に `requires: "page.edit"` を付けた（図形・カード・卓・タイマー・グループ・標高など）。見るだけの人には出ない。
- Updated dependencies [61ee9e6]
- Updated dependencies [56a137e]
  - @edv4h/usketch-shared@4.32.0
  - @edv4h/usketch-core@2.9.0
  - @edv4h/usketch-store@3.15.0
  - @edv4h/usketch-canvas-engine@1.8.6
  - @edv4h/usketch-connector-anchor@0.5.14
  - @edv4h/usketch-shape-utils@2.4.13

## 1.1.32

### Patch Changes

- Updated dependencies [5dc7d1b]
- Updated dependencies [8d13a3a]
- Updated dependencies [9aa4ddb]
- Updated dependencies [ba2c89c]
  - @edv4h/usketch-shared@4.31.0
  - @edv4h/usketch-store@3.14.0
  - @edv4h/usketch-shape-utils@2.4.12
  - @edv4h/usketch-canvas-engine@1.8.5
  - @edv4h/usketch-core@2.8.1
  - @edv4h/usketch-connector-anchor@0.5.13

## 1.1.31

### Patch Changes

- Updated dependencies [3566290]
  - @edv4h/usketch-shared@4.30.0
  - @edv4h/usketch-core@2.8.0
  - @edv4h/usketch-canvas-engine@1.8.4
  - @edv4h/usketch-store@3.13.2
  - @edv4h/usketch-connector-anchor@0.5.12
  - @edv4h/usketch-shape-utils@2.4.11

## 1.1.30

### Patch Changes

- Updated dependencies [66e8499]
  - @edv4h/usketch-shared@4.29.0
  - @edv4h/usketch-core@2.7.0
  - @edv4h/usketch-canvas-engine@1.8.3
  - @edv4h/usketch-store@3.13.1
  - @edv4h/usketch-connector-anchor@0.5.11
  - @edv4h/usketch-shape-utils@2.4.10

## 1.1.29

### Patch Changes

- Updated dependencies [3d0a677]
  - @edv4h/usketch-shared@4.28.0
  - @edv4h/usketch-store@3.13.0
  - @edv4h/usketch-canvas-engine@1.8.2
  - @edv4h/usketch-core@2.6.3
  - @edv4h/usketch-connector-anchor@0.5.10
  - @edv4h/usketch-shape-utils@2.4.9

## 1.1.28

### Patch Changes

- Updated dependencies [ba27be4]
  - @edv4h/usketch-canvas-engine@1.8.1

## 1.1.27

### Patch Changes

- Updated dependencies [ee82044]
- Updated dependencies [98df25b]
- Updated dependencies [e2d6d5e]
  - @edv4h/usketch-shared@4.27.0
  - @edv4h/usketch-canvas-engine@1.8.0
  - @edv4h/usketch-core@2.6.2
  - @edv4h/usketch-store@3.12.2
  - @edv4h/usketch-connector-anchor@0.5.9
  - @edv4h/usketch-shape-utils@2.4.8

## 1.1.26

### Patch Changes

- Updated dependencies [db5c6f9]
- Updated dependencies [db5c6f9]
  - @edv4h/usketch-canvas-engine@1.7.0
  - @edv4h/usketch-shared@4.26.0
  - @edv4h/usketch-core@2.6.1
  - @edv4h/usketch-store@3.12.1
  - @edv4h/usketch-connector-anchor@0.5.8
  - @edv4h/usketch-shape-utils@2.4.7

## 1.1.25

### Patch Changes

- b86508c: 層が 3D 表示での見え方を宣言できるようにし、描画距離をコアの状態にしました（3D 標準対応 P2a、#1466）。絵は変わりません。
  
  - **shared**: `Layer.view3d`（`tilt` / `depth` / `screen` / `hidden`、型 `LayerView3d`）と `SelectionForeground.view3d` を追加。`View3dState.drawDistance`、`view3dOverscanPx`、`LayerRenderContext.view3dOverscan` を追加
  - **canvas-engine**: 層の wrapper に `data-view3d` を付け、3D 表示中は背景を奥まで敷く幅（オーバースキャン）を `view3dOverscan` で各層に渡します。カメラの高さが毎フレーム変わっても、この値が変わらなければ層を描き直しません
  - **mode7**: 描画距離をコアの状態に置きます。`view3d` を宣言した層も傾けます（`tiltLayerIds` を渡したときはその一覧のまま）。`hidden` を宣言した層は 3D の間は出しません
  - **bg-grid / elevation**: オーバースキャンを `view3dOverscan` から読みます（`bg-grid:set-overscan` イベントも次のメジャーまで読みます）
  - **各プラグイン**: Mode 7 が既定で傾けていた層に `view3d` を宣言しました（崖・3D Shape・キャラは `depth`）
- Updated dependencies [4a0ff52]
- Updated dependencies [8ff6829]
- Updated dependencies [4a81786]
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
  - @edv4h/usketch-canvas-engine@1.6.0
  - @edv4h/usketch-store@3.12.0
  - @edv4h/usketch-connector-anchor@0.5.7
  - @edv4h/usketch-shape-utils@2.4.6

## 1.1.24

### Patch Changes

- Updated dependencies [b16cfe8]
- Updated dependencies [d81aad4]
- Updated dependencies [5adf284]
  - @edv4h/usketch-shared@4.24.0
  - @edv4h/usketch-core@2.5.0
  - @edv4h/usketch-canvas-engine@1.5.12
  - @edv4h/usketch-store@3.11.6
  - @edv4h/usketch-connector-anchor@0.5.6
  - @edv4h/usketch-shape-utils@2.4.5

## 1.1.23

### Patch Changes

- Updated dependencies [735c4b4]
  - @edv4h/usketch-canvas-engine@1.5.11

## 1.1.22

### Patch Changes

- Updated dependencies [55459fd]
  - @edv4h/usketch-shared@4.23.0
  - @edv4h/usketch-canvas-engine@1.5.10
  - @edv4h/usketch-core@2.4.13
  - @edv4h/usketch-store@3.11.5
  - @edv4h/usketch-connector-anchor@0.5.5
  - @edv4h/usketch-shape-utils@2.4.4

## 1.1.21

### Patch Changes

- Updated dependencies [9ffa649]
  - @edv4h/usketch-shared@4.22.0
  - @edv4h/usketch-canvas-engine@1.5.9
  - @edv4h/usketch-core@2.4.12
  - @edv4h/usketch-store@3.11.4
  - @edv4h/usketch-connector-anchor@0.5.4
  - @edv4h/usketch-shape-utils@2.4.3

## 1.1.20

### Patch Changes

- Updated dependencies [abc7f44]
  - @edv4h/usketch-shared@4.21.0
  - @edv4h/usketch-canvas-engine@1.5.8
  - @edv4h/usketch-core@2.4.11
  - @edv4h/usketch-store@3.11.3
  - @edv4h/usketch-connector-anchor@0.5.3
  - @edv4h/usketch-shape-utils@2.4.2

## 1.1.19

### Patch Changes

- Updated dependencies [df6edda]
  - @edv4h/usketch-shared@4.20.0
  - @edv4h/usketch-canvas-engine@1.5.7
  - @edv4h/usketch-core@2.4.10
  - @edv4h/usketch-store@3.11.2
  - @edv4h/usketch-connector-anchor@0.5.2
  - @edv4h/usketch-shape-utils@2.4.1

## 1.1.18

### Patch Changes

- Updated dependencies [f9702b7]
- Updated dependencies [04188f7]
- Updated dependencies [b6f7224]
- Updated dependencies [ca67108]
- Updated dependencies [a5dcd43]
  - @edv4h/usketch-canvas-engine@1.5.6
  - @edv4h/usketch-connector-anchor@0.5.1
  - @edv4h/usketch-store@3.11.1

## 1.1.17

### Patch Changes

- Updated dependencies [33a4ef2]
- Updated dependencies [157cce0]
  - @edv4h/usketch-store@3.11.0

## 1.1.16

### Patch Changes

- Updated dependencies [2fa13a5]
- Updated dependencies [2fe644e]
- Updated dependencies [19ec122]
- Updated dependencies [6f3ef3b]
- Updated dependencies [9b3a0a1]
  - @edv4h/usketch-shared@4.19.0
  - @edv4h/usketch-shape-utils@2.4.0
  - @edv4h/usketch-connector-anchor@0.5.0
  - @edv4h/usketch-store@3.10.0
  - @edv4h/usketch-canvas-engine@1.5.5
  - @edv4h/usketch-core@2.4.9

## 1.1.15

### Patch Changes

- Updated dependencies [1962032]
- Updated dependencies [8cb3482]
  - @edv4h/usketch-connector-anchor@0.4.9
  - @edv4h/usketch-shared@4.18.0
  - @edv4h/usketch-canvas-engine@1.5.4
  - @edv4h/usketch-core@2.4.8
  - @edv4h/usketch-store@3.9.2
  - @edv4h/usketch-shape-utils@2.3.1

## 1.1.14

### Patch Changes

- Updated dependencies [083ff59]
- Updated dependencies [7856e60]
- Updated dependencies [dc5d8d1]
  - @edv4h/usketch-shape-utils@2.3.0
  - @edv4h/usketch-shared@4.17.0
  - @edv4h/usketch-canvas-engine@1.5.3
  - @edv4h/usketch-core@2.4.7
  - @edv4h/usketch-store@3.9.1
  - @edv4h/usketch-connector-anchor@0.4.8

## 1.1.13

### Patch Changes

- Updated dependencies [bfba838]
  - @edv4h/usketch-shared@4.16.0
  - @edv4h/usketch-store@3.9.0
  - @edv4h/usketch-connector-anchor@0.4.7
  - @edv4h/usketch-canvas-engine@1.5.2
  - @edv4h/usketch-core@2.4.6
  - @edv4h/usketch-shape-utils@2.2.12

## 1.1.12

### Patch Changes

- Updated dependencies [38ca865]
- Updated dependencies [b71dd10]
  - @edv4h/usketch-shared@4.15.0
  - @edv4h/usketch-canvas-engine@1.5.1
  - @edv4h/usketch-core@2.4.5
  - @edv4h/usketch-store@3.8.1
  - @edv4h/usketch-connector-anchor@0.4.6
  - @edv4h/usketch-shape-utils@2.2.11

## 1.1.11

### Patch Changes

- Updated dependencies [fa69bfb]
- Updated dependencies [f4b7387]
  - @edv4h/usketch-shared@4.14.0
  - @edv4h/usketch-canvas-engine@1.5.0
  - @edv4h/usketch-store@3.8.0
  - @edv4h/usketch-core@2.4.4
  - @edv4h/usketch-connector-anchor@0.4.5
  - @edv4h/usketch-shape-utils@2.2.10

## 1.1.10

### Patch Changes

- Updated dependencies [1854e30]
  - @edv4h/usketch-store@3.7.0

## 1.1.9

### Patch Changes

- Updated dependencies [85b766e]
  - @edv4h/usketch-shared@4.13.0
  - @edv4h/usketch-store@3.6.0
  - @edv4h/usketch-canvas-engine@1.4.1
  - @edv4h/usketch-core@2.4.3
  - @edv4h/usketch-connector-anchor@0.4.4
  - @edv4h/usketch-shape-utils@2.2.9

## 1.1.8

### Patch Changes

- Updated dependencies [102a284]
  - @edv4h/usketch-canvas-engine@1.4.0
  - @edv4h/usketch-shared@4.12.0
  - @edv4h/usketch-core@2.4.2
  - @edv4h/usketch-store@3.5.4
  - @edv4h/usketch-connector-anchor@0.4.3
  - @edv4h/usketch-shape-utils@2.2.8

## 1.1.7

### Patch Changes

- Updated dependencies [5e301c0]
  - @edv4h/usketch-shared@4.11.0
  - @edv4h/usketch-canvas-engine@1.3.5
  - @edv4h/usketch-core@2.4.1
  - @edv4h/usketch-store@3.5.3
  - @edv4h/usketch-connector-anchor@0.4.2
  - @edv4h/usketch-shape-utils@2.2.7

## 1.1.6

### Patch Changes

- Updated dependencies [9747462]
  - @edv4h/usketch-shared@4.10.0
  - @edv4h/usketch-core@2.4.0
  - @edv4h/usketch-canvas-engine@1.3.4
  - @edv4h/usketch-store@3.5.2
  - @edv4h/usketch-connector-anchor@0.4.1
  - @edv4h/usketch-shape-utils@2.2.6

## 1.1.5

### Patch Changes

- Updated dependencies [bba174a]
  - @edv4h/usketch-connector-anchor@0.4.0
  - @edv4h/usketch-shared@4.9.0
  - @edv4h/usketch-canvas-engine@1.3.3
  - @edv4h/usketch-core@2.3.2
  - @edv4h/usketch-store@3.5.1
  - @edv4h/usketch-shape-utils@2.2.5

## 1.1.4

### Patch Changes

- Updated dependencies [15f1fe7]
  - @edv4h/usketch-shape-utils@2.2.4

## 1.1.3

### Patch Changes

- Updated dependencies [6c6702b]
  - @edv4h/usketch-shared@4.8.0
  - @edv4h/usketch-store@3.5.0
  - @edv4h/usketch-canvas-engine@1.3.2
  - @edv4h/usketch-core@2.3.1
  - @edv4h/usketch-connector-anchor@0.3.6
  - @edv4h/usketch-shape-utils@2.2.3

## 1.1.2

### Patch Changes

- Updated dependencies [359d732]
  - @edv4h/usketch-shared@4.7.0
  - @edv4h/usketch-core@2.3.0
  - @edv4h/usketch-canvas-engine@1.3.1
  - @edv4h/usketch-store@3.4.1
  - @edv4h/usketch-connector-anchor@0.3.5
  - @edv4h/usketch-shape-utils@2.2.2

## 1.1.1

### Patch Changes

- Updated dependencies [a2cf227]
- Updated dependencies [759e7be]
- Updated dependencies [4764580]
  - @edv4h/usketch-shared@4.6.0
  - @edv4h/usketch-core@2.2.0
  - @edv4h/usketch-store@3.4.0
  - @edv4h/usketch-canvas-engine@1.3.0
  - @edv4h/usketch-connector-anchor@0.3.4
  - @edv4h/usketch-shape-utils@2.2.1

## 1.1.0

### Minor Changes

- a65da25: shape/tool 系の操作を Action レジストリに完全移行し、追従設定 UI を撤去（Control HUD に一本化）。ホストアプリに専用 UI を足さなくても操作できる。
  - **新規 Action**（`ctx.actions.register`、Control HUD が自動 UI 化）:
    - tool-select: 選択オブジェクトの `fill`/`stroke`/`strokeWidth`/`opacity`、`Bring to front`/`Send to back`/`Delete`（group "Selection"）。→ 追従 StylePanel を置換。
    - connector: 選択コネクタの `arrowHead`/`pathType`/`sourceAnchor`/`targetAnchor`（端点再計算込み）。→ 追従 ConnectorPropertyBar を置換。
    - wireframe / domain-design / basic-shape: サブタイプ選択。
    - export: PNG / SVG / JSON。
  - **撤去した追従設定 UI**（機能は Action として存続）:
    - freedraw の設定 palette レイヤー（`freedraw-cursor` は維持）。
    - card の操作メニュー（`card-menu` レイヤー / CardActionMenu）。手札トレイは維持。
  - 直接操作ハンドル（resize/rotate・connector 端点/アンカー/ラベル編集）は対象外で維持。

  apps/web 側では Toolbar のツール列/undo-redo/背景/StylePanel と ConnectorPropertyBar プラグインを撤去（Cloud/AI・theme・command palette・zoom は据え置き）。

### Patch Changes

- Updated dependencies [23fcc87]
- Updated dependencies [8c1df08]
- Updated dependencies [51216e7]
- Updated dependencies [1b75eb1]
- Updated dependencies [c7ff8d9]
  - @edv4h/usketch-shape-utils@2.2.0
  - @edv4h/usketch-shared@4.5.0
  - @edv4h/usketch-core@2.1.0
  - @edv4h/usketch-canvas-engine@1.2.1
  - @edv4h/usketch-store@3.3.1
  - @edv4h/usketch-connector-anchor@0.3.3

## 1.0.5

### Patch Changes

- Updated dependencies [a7b3e78]
  - @edv4h/usketch-shared@4.4.0
  - @edv4h/usketch-store@3.3.0
  - @edv4h/usketch-canvas-engine@1.2.0
  - @edv4h/usketch-core@2.0.5
  - @edv4h/usketch-connector-anchor@0.3.2
  - @edv4h/usketch-shape-utils@2.1.2

## 1.0.4

### Patch Changes

- Updated dependencies [05b6e0b]
  - @edv4h/usketch-shared@4.3.0
  - @edv4h/usketch-store@3.2.0
  - @edv4h/usketch-canvas-engine@1.1.5
  - @edv4h/usketch-core@2.0.4
  - @edv4h/usketch-connector-anchor@0.3.1
  - @edv4h/usketch-shape-utils@2.1.1

## 1.0.3

### Patch Changes

- a0c2cf9: 指定位置から「最も近い被らない位置」を求める機能を追加（#581）。
  - `@edv4h/usketch-shape-utils`: 純関数 `findFreePosition`（`ring` / `push` の2戦略）と `overlapsAny` を追加。
  - `@edv4h/usketch-plugin-free-position`（新規）: `free-position:find` イベントで問い合わせ可能。
    ボード上の shape を**回転考慮 AABB**で避けた最近傍の空き位置を返す。
  - `@edv4h/usketch-plugin-keyboard-shortcuts`: paste/duplicate が `free-position:find` を使い、
    複数 shape を相対配置を保ったままグループ単位で被らない位置へ自動配置（free-position 未登録時は
    従来の +20 オフセットにフォールバック）。desired bounds は `ShapeDefinition.getBounds` +
    回転考慮で算出し、平行移動は `ShapeDefinition.move` 経由で行う。
  - `@edv4h/usketch-connector-anchor`: `moveConnector`（`ShapeDefinition.move` 実装）を追加。
    コネクタの `sourcePoint` / `targetPoint` / `controlPoint`（絶対座標）を x/y と同じオフセットで
    平行移動する。
  - `@edv4h/usketch-plugin-shape-connector` / `@edv4h/usketch-plugin-domain-design`: コネクタ shape に
    `move: moveConnector` を登録。paste/duplicate/移動で endpoints が取り残されて形状が崩れるのを防ぐ。

- Updated dependencies [8d341b3]
- Updated dependencies [a0c2cf9]
  - @edv4h/usketch-shared@4.2.0
  - @edv4h/usketch-store@3.1.0
  - @edv4h/usketch-shape-utils@2.1.0
  - @edv4h/usketch-connector-anchor@0.3.0
  - @edv4h/usketch-canvas-engine@1.1.4
  - @edv4h/usketch-core@2.0.3

## 1.0.2

### Patch Changes

- Updated dependencies [3e53816]
  - @edv4h/usketch-shared@4.1.0
  - @edv4h/usketch-canvas-engine@1.1.3
  - @edv4h/usketch-core@2.0.2
  - @edv4h/usketch-store@3.0.1
  - @edv4h/usketch-connector-anchor@0.2.3
  - @edv4h/usketch-shape-utils@2.0.3

## 1.0.1

### Patch Changes

- fa92cf8: **BREAKING (TypeScript)**: `BoardStore` interface gains three required members — `getDefaultToolId()`, `setDefaultToolId(id)`, `resetToDefaultTool()`. Code that implements or mocks `BoardStore` (or `BoardState`) must add these members.

  Plugins that want to return to the default tool after use now call `store.resetToDefaultTool()` instead of the previous hardcoded `setActiveToolId("select")` pattern. Consumers can change the default with `store.setDefaultToolId(id)` (or read it via `store.getDefaultToolId()`). The initial default remains `"select"`, and a new `default-tool:changed` mutation event is emitted when it changes.

  Fixes #469.

- Updated dependencies [fa92cf8]
- Updated dependencies [ad8e01d]
  - @edv4h/usketch-shared@4.0.0
  - @edv4h/usketch-store@3.0.0
  - @edv4h/usketch-canvas-engine@1.1.2
  - @edv4h/usketch-core@2.0.1
  - @edv4h/usketch-connector-anchor@0.2.2
  - @edv4h/usketch-shape-utils@2.0.2

## 1.0.0

### Major Changes

- ee6fc3e: **BREAKING**: Plugin lifecycle reworked for React StrictMode safety. Fixes #609.

  `UsketchPlugin.setup(ctx)` now returns the teardown function directly; the `teardown` property on `UsketchPlugin` has been removed. All plugins that previously exported a module-level singleton object (e.g. `selectToolPlugin`, `panToolPlugin`, `gridBgPlugin`) are now factory functions (`createSelectToolPlugin()`, `createPanToolPlugin()`, `createGridBgPlugin()`). Each `createApp` call now owns its own plugin instance and teardown closure, so a second mount cannot overwrite the first's cleanup state.

  `createApp` collects per-instance teardowns and runs them in LIFO order on `destroy()`. `destroy()` is idempotent — repeated calls are no-ops. If a later plugin's `setup` throws, the teardowns collected so far roll back in LIFO order.

  **Migration**:
  1. Replace singleton imports with factory calls at the call site:

     ```diff
     - import { selectToolPlugin, panToolPlugin, gridBgPlugin } from "@edv4h/usketch-plugin-...";
     + import { createSelectToolPlugin, createPanToolPlugin, createGridBgPlugin } from "@edv4h/usketch-plugin-...";

       const app = await createApp({
         store,
     -   plugins: [selectToolPlugin, panToolPlugin, gridBgPlugin],
     +   plugins: [createSelectToolPlugin(), createPanToolPlugin(), createGridBgPlugin()],
       });
     ```

  2. When authoring a custom plugin, return the cleanup from `setup` instead of assigning it to `this.teardown`:
     ```diff
       setup(ctx) {
         const off = ctx.events.on("…", handler);
     -   (this as UsketchPlugin).teardown = () => off();
     +   return () => off();
       },
     - teardown() { … },
     ```
  3. Build plugin arrays inside `useEffect` (or any per-mount scope), not at module level — even with factory functions, sharing a single instance across mounts undoes StrictMode safety.

  Plugins that already shipped as `createXxxPlugin()` (e.g. `createDomRendererPlugin`, `createPresenceCursorPlugin`) keep their factory names; only the `teardown` property has moved to the `setup` return value.

### Patch Changes

- Updated dependencies [ee6fc3e]
  - @edv4h/usketch-shared@3.0.0
  - @edv4h/usketch-core@2.0.0
  - @edv4h/usketch-canvas-engine@1.1.1
  - @edv4h/usketch-store@2.0.1
  - @edv4h/usketch-connector-anchor@0.2.1
  - @edv4h/usketch-shape-utils@2.0.1

## 0.2.0

### Minor Changes

- 673ff7a: 新パッケージ `@edv4h/usketch-connector-anchor` を追加。anchor 計算 / endpoint hit-test /
  position tracking / cascade delete のロジックを `usketch-plugin-shape-connector` から
  抽出し、他の connector plugin が再利用できる純粋ロジック層として独立。

  `usketch-plugin-domain-design` は新パッケージを使って独自の `domain-connector`
  shape type を実装。BoundedContext / Aggregate / ClassBox 同士を結ぶときに
  **anchor 吸着 / shape 移動追従 / cascade delete** が標準 connector と同等に
  動作する。relation 種別 (context-map / tactical) と multiplicity / upstream /
  label は新規の DDD connector property bar で編集可能。

  なお endpoint ハンドルでの再接続は本リリースではまだ実装されていない（標準 connector
  の `EndpointOverlay` を `domain-connector` まで広げる作業は follow-up）。endpoint を
  変えたい場合は connector を作り直すか、source/target shape を編集する。

  破壊的変更:
  - 旧 `domain-context-map-connector` / `domain-tactical-connector` shape type を廃止
  - 既存ボードの旧 connector データは migration なし（クリーンスタート）

  `usketch-plugin-shape-connector` の外部 API は変わらない（内部リファクタのみ patch）。

- 0c838a8: Add `@edv4h/usketch-plugin-domain-design` — the official plugin for drawing **DDD** diagrams (both strategic and tactical) on a uSketch board.

  Provides 5 shape types under a single `domain-draw` tool (shortcut `d`):
  - **Strategic**: `domain-bounded-context` (with team / Core/Supporting/Generic classification), `domain-context-map-connector` (Customer/Supplier, Conformist, ACL, Shared Kernel, OHS, Partnership, Published Language, Separate Ways).
  - **Tactical**: `domain-aggregate`, `domain-class-box` (Entity / ValueObject / Service / Repository / DomainEvent / Factory with stereotype dropdown, class name, attributes, methods), `domain-tactical-connector` (inheritance / realization / composition / aggregation / association / dependency).

  Inline editing is supported: double-click a `domain-bounded-context` / `domain-aggregate` / `domain-class-box` to edit its name (plus attributes / methods / stereotype for ClassBox). Edits go through the command system and are undoable.

  This is the **first official plugin to fully use `ShapeData<TMeta>`'s `meta` field** for domain-specific data — the pattern recommended in `shape-system.mdx`. Existing plugins (`connector`, `frame`, `text`, ...) currently put intrinsic fields directly on `ShapeData`; migrating them to `meta` is tracked as a follow-up.

  `apps/web` registers the plugin in its default `basePlugins` array, so it's available out of the box.

### Patch Changes

- Updated dependencies [673ff7a]
- Updated dependencies [5766fa8]
- Updated dependencies [899b4b2]
- Updated dependencies [1265b13]
- Updated dependencies [f8fee37]
- Updated dependencies [3238756]
- Updated dependencies [2f4f755]
- Updated dependencies [9b64581]
- Updated dependencies [dcc2c10]
  - @edv4h/usketch-connector-anchor@0.2.0
  - @edv4h/usketch-shared@2.0.0
  - @edv4h/usketch-core@1.1.0
  - @edv4h/usketch-canvas-engine@1.1.0
  - @edv4h/usketch-shape-utils@2.0.0
  - @edv4h/usketch-store@2.0.0

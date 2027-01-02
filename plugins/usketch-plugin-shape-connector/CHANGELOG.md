# @edv4h/usketch-plugin-shape-connector

## 3.6.3

### Patch Changes

- Updated dependencies [75943aa]
- Updated dependencies [603f984]
  - @edv4h/usketch-store@3.16.3
  - @edv4h/usketch-shape-utils@2.5.2

## 3.6.2

### Patch Changes

- Updated dependencies [8ddb6c1]
- Updated dependencies [8ddb6c1]
  - @edv4h/usketch-core@3.0.0
  - @edv4h/usketch-shared@4.36.0
  - @edv4h/usketch-canvas-engine@1.8.10
  - @edv4h/usketch-store@3.16.2
  - @edv4h/usketch-connector-anchor@0.6.1
  - @edv4h/usketch-shape-utils@2.5.1

## 3.6.1

### Patch Changes

- 1dce01c: 矢じりと線種の描画処理を `@edv4h/usketch-shape-utils` に移した（`arrowSizeFor` / `lineDashProps` / `arrowHeadPoints` / `hasStartArrow` / `hasEndArrow` と型 `ArrowHead` / `LineStyle`）。コネクタはそこから使うようになったが、見た目は変わらない。基本図形の線に矢じりを付けるための準備。
- Updated dependencies [1dce01c]
  - @edv4h/usketch-shape-utils@2.5.0

## 3.6.0

### Minor Changes

- 82320fe: feat(shape-connector): add a connector line style (solid / dashed / dotted).
  
  `ConnectorShapeData.lineStyle` (`"solid" | "dashed" | "dotted"`, unset = solid) draws the line with a stroke dash pattern that scales with the stroke width; arrow heads stay solid. The `connector:line-style` action sets it on the selected connector (undoable via `createBatchUpdateShapesCommand`), and `LineStyle` is exported from both packages.

### Patch Changes

- Updated dependencies [ecf7938]
- Updated dependencies [96cc840]
- Updated dependencies [82320fe]
  - @edv4h/usketch-shared@4.35.0
  - @edv4h/usketch-connector-anchor@0.6.0
  - @edv4h/usketch-canvas-engine@1.8.9
  - @edv4h/usketch-core@2.9.3
  - @edv4h/usketch-store@3.16.1

## 3.5.10

### Patch Changes

- Updated dependencies [546c8b8]
  - @edv4h/usketch-shared@4.34.0
  - @edv4h/usketch-store@3.16.0
  - @edv4h/usketch-canvas-engine@1.8.8
  - @edv4h/usketch-core@2.9.2
  - @edv4h/usketch-connector-anchor@0.5.16

## 3.5.9

### Patch Changes

- Updated dependencies [1b665c3]
  - @edv4h/usketch-shared@4.33.0
  - @edv4h/usketch-canvas-engine@1.8.7
  - @edv4h/usketch-core@2.9.1
  - @edv4h/usketch-store@3.15.1
  - @edv4h/usketch-connector-anchor@0.5.15

## 3.5.8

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

## 3.5.7

### Patch Changes

- Updated dependencies [5dc7d1b]
- Updated dependencies [8d13a3a]
- Updated dependencies [9aa4ddb]
- Updated dependencies [ba2c89c]
  - @edv4h/usketch-shared@4.31.0
  - @edv4h/usketch-store@3.14.0
  - @edv4h/usketch-canvas-engine@1.8.5
  - @edv4h/usketch-core@2.8.1
  - @edv4h/usketch-connector-anchor@0.5.13

## 3.5.6

### Patch Changes

- Updated dependencies [3566290]
  - @edv4h/usketch-shared@4.30.0
  - @edv4h/usketch-core@2.8.0
  - @edv4h/usketch-canvas-engine@1.8.4
  - @edv4h/usketch-store@3.13.2
  - @edv4h/usketch-connector-anchor@0.5.12

## 3.5.5

### Patch Changes

- Updated dependencies [66e8499]
  - @edv4h/usketch-shared@4.29.0
  - @edv4h/usketch-core@2.7.0
  - @edv4h/usketch-canvas-engine@1.8.3
  - @edv4h/usketch-store@3.13.1
  - @edv4h/usketch-connector-anchor@0.5.11

## 3.5.4

### Patch Changes

- Updated dependencies [3d0a677]
  - @edv4h/usketch-shared@4.28.0
  - @edv4h/usketch-store@3.13.0
  - @edv4h/usketch-canvas-engine@1.8.2
  - @edv4h/usketch-core@2.6.3
  - @edv4h/usketch-connector-anchor@0.5.10

## 3.5.3

### Patch Changes

- Updated dependencies [ba27be4]
  - @edv4h/usketch-canvas-engine@1.8.1

## 3.5.2

### Patch Changes

- Updated dependencies [ee82044]
- Updated dependencies [98df25b]
- Updated dependencies [e2d6d5e]
  - @edv4h/usketch-shared@4.27.0
  - @edv4h/usketch-canvas-engine@1.8.0
  - @edv4h/usketch-core@2.6.2
  - @edv4h/usketch-store@3.12.2
  - @edv4h/usketch-connector-anchor@0.5.9

## 3.5.1

### Patch Changes

- Updated dependencies [db5c6f9]
- Updated dependencies [db5c6f9]
  - @edv4h/usketch-canvas-engine@1.7.0
  - @edv4h/usketch-shared@4.26.0
  - @edv4h/usketch-core@2.6.1
  - @edv4h/usketch-store@3.12.1
  - @edv4h/usketch-connector-anchor@0.5.8

## 3.5.0

### Minor Changes

- 7b1ec3c: Plugins can add their own handles to the select tool. `ctx.ui.selectionHandles` (`SelectionHandleProvider`, `app.selectionHandles`) takes a provider that lists handles for the current selection / hover, draws them, and runs a drag when one is pressed. The select tool hit-tests them after its own rotation / resize handles (which always win; a handle sitting on one is not shown), draws them in one layer above the selection frame (`SELECT_TOOL_LAYER_IDS.handles`, order 81), sets their cursor through its own cursor override, passes them its overlay colors, and hides them while it moves, resizes or rotates shapes or draws a marquee. A press on a handle that does nothing selects the handle's shape.
  
  The connector's end handles and anchor dots now use it (`CONNECTOR_HANDLE_IDS`), instead of their own layers. This fixes: a dot drawn on top of a resize handle stealing the press; a click on a hovered shape's edge dot doing nothing; the shape under the pointer showing its dots during an end drag; handles drawn in a fixed blue instead of the selection color; and drag state shared between two boards on one page. The `connector-endpoints` and `connector-anchor-handles` layers are gone (`CONNECTOR_LAYER_IDS.endpoints` / `.anchorHandles` are deprecated); to turn the dots off at runtime, use `app.selectionHandles.unregister(CONNECTOR_HANDLE_IDS.anchors)`. The handles need a select tool from this release.
  
  mode7 tilts the new handles layer with the board.

### Patch Changes

- 3633a47: Dragging a connector end now lands where the pointer is when the canvas does not start at the page's top-left (e.g. a side panel pushes it right). The drag read `window` client coordinates as canvas coordinates; it now reads the canvas `canvas:pointermove` / `canvas:pointerup` events, so it also follows a zoom made mid-drag. A release off the canvas ends at the last point the canvas reported. The anchor handles of the shape under the pointer are no longer shown during an endpoint drag, since the drop never snaps to them.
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

## 3.4.8

### Patch Changes

- Updated dependencies [b16cfe8]
- Updated dependencies [d81aad4]
- Updated dependencies [5adf284]
  - @edv4h/usketch-shared@4.24.0
  - @edv4h/usketch-core@2.5.0
  - @edv4h/usketch-canvas-engine@1.5.12
  - @edv4h/usketch-store@3.11.6
  - @edv4h/usketch-connector-anchor@0.5.6

## 3.4.7

### Patch Changes

- Updated dependencies [735c4b4]
  - @edv4h/usketch-canvas-engine@1.5.11

## 3.4.6

### Patch Changes

- Updated dependencies [55459fd]
  - @edv4h/usketch-shared@4.23.0
  - @edv4h/usketch-canvas-engine@1.5.10
  - @edv4h/usketch-core@2.4.13
  - @edv4h/usketch-store@3.11.5
  - @edv4h/usketch-connector-anchor@0.5.5

## 3.4.5

### Patch Changes

- Updated dependencies [9ffa649]
  - @edv4h/usketch-shared@4.22.0
  - @edv4h/usketch-canvas-engine@1.5.9
  - @edv4h/usketch-core@2.4.12
  - @edv4h/usketch-store@3.11.4
  - @edv4h/usketch-connector-anchor@0.5.4

## 3.4.4

### Patch Changes

- Updated dependencies [abc7f44]
  - @edv4h/usketch-shared@4.21.0
  - @edv4h/usketch-canvas-engine@1.5.8
  - @edv4h/usketch-core@2.4.11
  - @edv4h/usketch-store@3.11.3
  - @edv4h/usketch-connector-anchor@0.5.3

## 3.4.3

### Patch Changes

- 42c2e08: The anchor-handle hover no longer hit-tests every shape on each pointer move while the pointer is held down (shape drag, marquee, resize), since the handles are hidden then; the hover is resolved once at pointerup instead. No visible change.
- Updated dependencies [df6edda]
  - @edv4h/usketch-shared@4.20.0
  - @edv4h/usketch-canvas-engine@1.5.7
  - @edv4h/usketch-core@2.4.10
  - @edv4h/usketch-store@3.11.2
  - @edv4h/usketch-connector-anchor@0.5.2

## 3.4.2

### Patch Changes

- Updated dependencies [f9702b7]
- Updated dependencies [04188f7]
- Updated dependencies [b6f7224]
- Updated dependencies [ca67108]
- Updated dependencies [a5dcd43]
  - @edv4h/usketch-canvas-engine@1.5.6
  - @edv4h/usketch-connector-anchor@0.5.1
  - @edv4h/usketch-store@3.11.1

## 3.4.1

### Patch Changes

- Updated dependencies [33a4ef2]
- Updated dependencies [157cce0]
  - @edv4h/usketch-store@3.11.0

## 3.4.0

### Minor Changes

- 19ec122: custom アンカーの端点を接続先 shape からの相対位置（`sourceAnchorRatio` / `targetAnchorRatio`）として保持し、tracker がそこから端点を再計算するように変更。フレームごと・範囲選択ごとに矢印を移動したとき、端点が二重に移動して矢印が変な方向を向く不具合を修正。`getAnchorRatio` / `getPointFromAnchorRatio` を追加。
  
  比率を持たない既存データの custom 端点は、tracker が初期化時・追加時の位置から比率を補完し、最初に追従したときに書き込む。HUD のアンカー変更は `computeAnchorChange`（新規 export）に切り出し、「手動」に切り替えても端点が shape の中心に飛ばず、現在の位置を保つようにした。
- 6f3ef3b: feat(connector): コネクタの自由端点に対応（通常の矢印）。`createConnectorPlugin({ freeEnds: true })` で有効になる（既定は無効で、従来どおり両端とも図形が必要）。
  
  - `connector-draw`（L）とアンカーハンドルからの作成で、図形上なら接続、何もない所ならその座標で端点を固定する（片側だけの接続も可、画面上 4px 未満のドラッグは破棄）
  - フレーム / グループの内側は「何もない所」として扱い、辺の近く（画面上 8px 以内）でだけ接続する
  - 端点ハンドルのドラッグで自由端の移動・図形への接続・切り離しができる
  - 片側接続のコネクタは接続側だけ図形に追従し、接続先の図形が削除されると切り離して自由端になる（select の Delete とグループ削除では Undo で再接続）
  - L ツールはドラッグが始まるまでプレビュー用のコネクタを store に追加しない
  - 端点の解決ロジック（`resolveConnectorEnds` / `moveConnectorEnd` / `computeEndpointDrop` / `findEndShapeAtPoint` など）を export
  - `CascadeDeleteStore` に `updateShape` が必須になった

### Patch Changes

- Updated dependencies [2fa13a5]
- Updated dependencies [2fe644e]
- Updated dependencies [19ec122]
- Updated dependencies [6f3ef3b]
- Updated dependencies [9b3a0a1]
  - @edv4h/usketch-shared@4.19.0
  - @edv4h/usketch-connector-anchor@0.5.0
  - @edv4h/usketch-store@3.10.0
  - @edv4h/usketch-canvas-engine@1.5.5
  - @edv4h/usketch-core@2.4.9

## 3.3.11

### Patch Changes

- 1962032: refactor(connector-anchor): `findShapeAtPoint` のコンテナ判定を `frame` / `group` の型名ハードコードから `ShapeDefinition.container` 宣言（`isShapeContainer`）に置き換え。`container` を宣言する他の図形（例: voice-notes の voice-frame）も、コネクタの接続先判定で中の図形より後回しにされるようになる。`isShapeContainer` は `container` だけを持つ定義も受け取れるよう引数型を `Pick<ShapeDefinition, "container">` に広げた（後方互換）。
- Updated dependencies [1962032]
- Updated dependencies [8cb3482]
  - @edv4h/usketch-connector-anchor@0.4.9
  - @edv4h/usketch-shared@4.18.0
  - @edv4h/usketch-canvas-engine@1.5.4
  - @edv4h/usketch-core@2.4.8
  - @edv4h/usketch-store@3.9.2

## 3.3.10

### Patch Changes

- 38e6c99: 選択ツールのアンカーハンドル（図形ホバーで出る接続点からコネクタを引く操作）の接続先判定を、コネクタツール・端点ドラッグと同じ `findShapeAtPoint`（`@edv4h/usketch-connector-anchor`）に統一する。独自実装だった `findNonConnectorShape` を削除し、次のように揃う:
  
  - 重なった図形は挿入順ではなく zIndex 順で最前面のものを接続先にする（前面へ移動した図形が正しく選ばれる）
  - 非表示・ロック中の図形（とロックされたコンテナの子）にはアンカーハンドルを出さず、接続先にもしない
  - `domain-connector` も接続先から除外する

## 3.3.9

### Patch Changes

- 959e64b: アンカーハンドルで auto アンカーに接続したとき、端点が相手 shape の中心ではなく辺上の交点として保存されるように修正 (#810)
- Updated dependencies [dc5d8d1]
  - @edv4h/usketch-shared@4.17.0
  - @edv4h/usketch-canvas-engine@1.5.3
  - @edv4h/usketch-core@2.4.7
  - @edv4h/usketch-store@3.9.1
  - @edv4h/usketch-connector-anchor@0.4.8

## 3.3.8

### Patch Changes

- Updated dependencies [bfba838]
  - @edv4h/usketch-shared@4.16.0
  - @edv4h/usketch-store@3.9.0
  - @edv4h/usketch-connector-anchor@0.4.7
  - @edv4h/usketch-canvas-engine@1.5.2
  - @edv4h/usketch-core@2.4.6

## 3.3.7

### Patch Changes

- Updated dependencies [38ca865]
- Updated dependencies [b71dd10]
  - @edv4h/usketch-shared@4.15.0
  - @edv4h/usketch-canvas-engine@1.5.1
  - @edv4h/usketch-core@2.4.5
  - @edv4h/usketch-store@3.8.1
  - @edv4h/usketch-connector-anchor@0.4.6

## 3.3.6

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
  - @edv4h/usketch-canvas-engine@1.5.0
  - @edv4h/usketch-store@3.8.0
  - @edv4h/usketch-core@2.4.4
  - @edv4h/usketch-connector-anchor@0.4.5

## 3.3.5

### Patch Changes

- Updated dependencies [1854e30]
  - @edv4h/usketch-store@3.7.0

## 3.3.4

### Patch Changes

- Updated dependencies [85b766e]
  - @edv4h/usketch-shared@4.13.0
  - @edv4h/usketch-store@3.6.0
  - @edv4h/usketch-canvas-engine@1.4.1
  - @edv4h/usketch-core@2.4.3
  - @edv4h/usketch-connector-anchor@0.4.4

## 3.3.3

### Patch Changes

- Updated dependencies [102a284]
  - @edv4h/usketch-canvas-engine@1.4.0
  - @edv4h/usketch-shared@4.12.0
  - @edv4h/usketch-core@2.4.2
  - @edv4h/usketch-store@3.5.4
  - @edv4h/usketch-connector-anchor@0.4.3

## 3.3.2

### Patch Changes

- Updated dependencies [5e301c0]
  - @edv4h/usketch-shared@4.11.0
  - @edv4h/usketch-canvas-engine@1.3.5
  - @edv4h/usketch-core@2.4.1
  - @edv4h/usketch-store@3.5.3
  - @edv4h/usketch-connector-anchor@0.4.2

## 3.3.1

### Patch Changes

- Updated dependencies [9747462]
  - @edv4h/usketch-shared@4.10.0
  - @edv4h/usketch-core@2.4.0
  - @edv4h/usketch-canvas-engine@1.3.4
  - @edv4h/usketch-store@3.5.2
  - @edv4h/usketch-connector-anchor@0.4.1

## 3.3.0

### Minor Changes

- bba174a: 回転まわりの選択 UI を修正。
  - **複数選択したシェイプを回転できるようにした**。従来は回転ハンドルの検出が単一選択限定で、複数選択（グループ化していない選択）は回転できなかった。複数選択のバウンディングボックスの角外側に回転ゾーンを追加し、選択中の全シェイプを共通中心まわりに剛体回転する `startMultiRotateSession` を追加（コネクタは端点回転、undo/redo 対応）。ホバー時は回転カーソルも出る。
  - **図形のコネクタ・アンカーハンドル（上下左右）が図形の回転に追従するようにした**。従来は回転した図形でもアンカー（コネクタの始点/接続点）が軸平行の辺の中点に出ていて、辺から外れていた。`getAnchorPoint` / `clampToShapeEdge` を回転対応にし（ローカル座標で計算 → 中心まわりに回転して world 座標へ）、選択時の外側オフセットも辺の法線方向へ回すようにした。これで回転済み図形からも正しい辺の位置でコネクタを繋げられる。
  - **グループ回転でコネクタが崩れる不具合を修正**。コネクタは形状を端点（絶対座標）で定義するため、グループ回転で `rotation` を焼き込むと二重変換で線・ハンドルが崩れていた。`ShapeDefinition.rotate` フック（`move` と対）を追加し、コネクタは端点を回して `rotation` は据え置く（`rotateConnector`）。
  - **回転ハンドルのカーソルを角ごとの回転アイコンにした**。従来は全ての角で `grab` 固定だったが、掴んだ角（ne/se/sw/nw）＋シェイプの現在回転角に合わせた回転カーソル（150°円弧＋接線方向ダブル矢じりの SVG data URI）を表示する。`tool-helpers` に `getRotationCursor(corner, rotationDeg)` を追加し、`findRotationHandleAtScreenPoint` はどの角かも返すようになった。

### Patch Changes

- Updated dependencies [bba174a]
  - @edv4h/usketch-connector-anchor@0.4.0
  - @edv4h/usketch-shared@4.9.0
  - @edv4h/usketch-canvas-engine@1.3.3
  - @edv4h/usketch-core@2.3.2
  - @edv4h/usketch-store@3.5.1

## 3.2.4

### Patch Changes

- 726f001: コネクタの矢じり(頭)のサイズを線の太さ(strokeWidth)に追従させる。従来は固定サイズ(10px)で、線を太くしても頭だけ細いままだった。既定の太さ(2)では従来サイズを維持し、太い線ほど頭も比例して大きくなる。

## 3.2.3

### Patch Changes

- Updated dependencies [6c6702b]
  - @edv4h/usketch-shared@4.8.0
  - @edv4h/usketch-store@3.5.0
  - @edv4h/usketch-canvas-engine@1.3.2
  - @edv4h/usketch-core@2.3.1
  - @edv4h/usketch-connector-anchor@0.3.6

## 3.2.2

### Patch Changes

- Updated dependencies [359d732]
  - @edv4h/usketch-shared@4.7.0
  - @edv4h/usketch-core@2.3.0
  - @edv4h/usketch-canvas-engine@1.3.1
  - @edv4h/usketch-store@3.4.1
  - @edv4h/usketch-connector-anchor@0.3.5

## 3.2.1

### Patch Changes

- Updated dependencies [a2cf227]
- Updated dependencies [759e7be]
- Updated dependencies [4764580]
  - @edv4h/usketch-shared@4.6.0
  - @edv4h/usketch-core@2.2.0
  - @edv4h/usketch-store@3.4.0
  - @edv4h/usketch-canvas-engine@1.3.0
  - @edv4h/usketch-connector-anchor@0.3.4

## 3.2.0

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

- 6c661d5: Copilot レビュー指摘の堅牢性修正（#702 マージ後の追随分）:
  - **debug-hud / Control パネル**: Action 実行を `try/catch` + Promise `.catch` で内包し、`finally` で UI 再評価（`isActive`/`isEnabled`）を必ず実行（unhandled rejection 防止・実行後の状態反映を保証）。`Clear canvas` は本番でも HUD が出るため確認ダイアログを追加（0 件は no-op）。
  - **shape-connector**: `setConnectorAnchor` が両端接続時しか動かず、片端未接続の connector で HUD action が silent no-op だった問題を修正（anchor フィールドは常に更新、座標再計算は両端接続時のみ）。

- Updated dependencies [8c1df08]
- Updated dependencies [51216e7]
- Updated dependencies [1b75eb1]
- Updated dependencies [c7ff8d9]
  - @edv4h/usketch-shared@4.5.0
  - @edv4h/usketch-core@2.1.0
  - @edv4h/usketch-canvas-engine@1.2.1
  - @edv4h/usketch-store@3.3.1
  - @edv4h/usketch-connector-anchor@0.3.3

## 3.1.1

### Patch Changes

- Updated dependencies [a7b3e78]
  - @edv4h/usketch-shared@4.4.0
  - @edv4h/usketch-store@3.3.0
  - @edv4h/usketch-canvas-engine@1.2.0
  - @edv4h/usketch-core@2.0.5
  - @edv4h/usketch-connector-anchor@0.3.2

## 3.1.0

### Minor Changes

- 2799931: 複数 shape 選択時に `AnchorHandleOverlay` が選択中の全 shape にアンカーハンドルを一斉表示して煩雑だった問題を修正し、表示タイミングをオプション化した（#675）。
  - `createConnectorPlugin()` の `anchorHandles` オプションを `boolean | AnchorHandleMode` に拡張:
    - `"single"`（**既定**）— 単一選択時のみ選択由来のアンカーを表示（コネクタは通常 1 つの source から引くため）。
    - `"selection"` — 全選択 shape に表示（従来挙動）。
    - `"hover"` — ホバー中の shape のみ。
    - `true` = `"single"` / `false` = レイヤー無効（従来どおり）。
  - 個別 shape のホバー時アンカー表示はどのモードでも従来どおり機能する。
  - `AnchorHandleMode` 型を公開。

- 993f63c: コネクタの内蔵 UI をホストの裁量に分離した（#665）。
  - **パラメータ Toolbar（`ConnectorPropertyBar`）をパッケージから完全に撤去。** shape 定義が特定の設定 UI を規定すべきでないため、`createConnectorPlugin()` は property Toolbar を `layers.register` せず、コンポーネント自体もこのパッケージに含めない（UI はホスト管轄）。代わりにコネクタのデータ型 `ConnectorShapeData` / `ArrowHead` / `PathType` を公開し、ホストが自前 UI を組めるようにした。
  - 残りの UI レイヤーは `createConnectorPlugin(options?)` の per-layer フラグ `ConnectorPluginOptions` で出し分け可能に（`endpoints` / `labelEditor` / `anchorHandles`、いずれも既定 `true`）。`anchorHandles: false` でも `connector-draw` ツールでの作成は可能。
  - 安定 API として登録レイヤーの id 定数 `CONNECTOR_LAYER_IDS`（endpoints / labelEditor / anchorHandles）を公開。
  - shape 定義・作成ツール・位置追従・カスケード削除（コア挙動）は常に有効。

  **破壊的変更の注意点**: これまで `createConnectorPlugin()` だけで表示されていた property Toolbar は表示されなくなり、`ConnectorPropertyBar` コンポーネントの export も無くなる。従来の見た目が必要なホストは、公開されたデータ型を使って自前の property bar を実装する（apps/web は `src/plugins/connector-property-bar.tsx` に実装を持ち、`createConnectorPropertyBarPlugin()` で layer 登録する形で対応済み）。

### Patch Changes

- f880eea: コネクタの曲線(curve)の制御点をドラッグ調整する際、曲がり具合がドラッグ中は変化せず離した瞬間に反映されて分かりにくかった問題を修正。制御点ハンドルの `onMove` で `controlPoint` を store にライブ更新するようにし、曲線とハンドルがポインタに追従するようにした。undo 用の履歴は従来どおり `onUp` で1コマンドだけコミット(before=ドラッグ開始時の元値 / after=最終位置)。
- Updated dependencies [05b6e0b]
  - @edv4h/usketch-shared@4.3.0
  - @edv4h/usketch-store@3.2.0
  - @edv4h/usketch-canvas-engine@1.1.5
  - @edv4h/usketch-core@2.0.4
  - @edv4h/usketch-connector-anchor@0.3.1

## 3.0.3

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
  - @edv4h/usketch-connector-anchor@0.3.0
  - @edv4h/usketch-canvas-engine@1.1.4
  - @edv4h/usketch-core@2.0.3

## 3.0.2

### Patch Changes

- Updated dependencies [3e53816]
  - @edv4h/usketch-shared@4.1.0
  - @edv4h/usketch-canvas-engine@1.1.3
  - @edv4h/usketch-core@2.0.2
  - @edv4h/usketch-store@3.0.1
  - @edv4h/usketch-connector-anchor@0.2.3

## 3.0.1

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

## 3.0.0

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

## 2.0.0

### Major Changes

- 2f4f755: `ShapeData` contract redesign — layered 3-tier extension model. Closes #575.

  ## Breaking changes

  **1. `ShapeData` is now generic and strictly typed.**

  ```ts
  // Before
  interface ShapeData {
    /* core fields */
    [key: string]: unknown; // any field accepted
  }

  // After
  interface ShapeData<TMeta = Record<string, unknown>> {
    id: string;
    type: string;
    x: number;
    y: number;
    width: number;
    height: number;
    style: ShapeStyle;
    rotation?: number;
    zIndex?: string;
    createdAt?: number;
    updatedAt?: number;
    parentId?: string; // NEW — was implicit in plugins
    meta?: TMeta; // NEW — typed domain data
    [key: `x-${string}`]: unknown; // NEW — only `x-*` prefixed keys accepted
  }
  ```

  **2. `_createdAt` / `_updatedAt` renamed** to `createdAt` / `updatedAt` (no leading underscore). The fields are now explicit core fields instead of magic strings stamped by the store.

  **3. `canvas-filter`**: `TimeRangeFilter.field` type is now `"createdAt" | "updatedAt"` (was `"_createdAt" | "_updatedAt"`).

  ## Migration guide

  Shape data can live in three places, in this priority:
  1. **Core fields** — listed explicitly in `ShapeData`. Do not redefine.
  2. **Plugin-intrinsic fields** — declare an extension interface and use it inside your plugin:
     ```ts
     interface TextShapeData extends ShapeData {
       text: string;
       fontSize: number;
     }
     function render(shape: ShapeData) {
       const data = shape as TextShapeData;
       // ...
     }
     ```
  3. **Application/domain data — use `meta` (preferred)**:
     ```ts
     interface WeboardMeta { employeeId?: string }
     const shape: ShapeData<WeboardMeta> = { ..., meta: { employeeId: "emp_1" } };
     ```
  4. **Escape hatch — `x-*` prefix** for top-level fields `meta` cannot cover:
     ```ts
     const shape: ShapeData = { ..., "x-legacyFlag": true };
     ```

  Previously any field name was allowed via `[key: string]: unknown`. That is no longer the case: fields outside the `x-*` namespace must be defined by a plugin extension interface or core.

  If you persisted shapes with top-level domain fields like `{ employeeId: "emp_1" }`, either move them to `meta.employeeId`, or rename to `x-employeeId`. If you stamped shapes with `_createdAt` / `_updatedAt`, rename to `createdAt` / `updatedAt` in stored data.

  See the [shape-system](https://usketch.dev/docs/concepts/shape-system/) and [shape-plugin guide](https://usketch.dev/docs/guides/shape-plugin/) for the full contract.

### Minor Changes

- dcc2c10: ShapeDefinition に shape 自身を AI / 認識 / debug 用に表現する optional な
  拡張ポイント API を追加した。これまで `ai-agent` / `ai-copilot` / `ai-recognize`
  / `debug-hud` が shape 固有フィールド (`text`, `points`, `src`, `cornerRadius`
  等) を読むために使っていた inline cast を、shape プラグイン側の自己宣言に
  置き換える。

  新 API (`packages/shared` の `ShapeDefinition`):
  - `serializeForAi?(shape, ctx?) => Record<string, unknown>` — LLM プロンプト
    埋め込み向けのフラットな表現。慣習として `text: string` は人間可読 label、
    `pointCount: number` は頂点数として cross-shape に解釈される。
  - `serializeForRecognition?(shape, ctx?) => unknown` — 手書き / OCR 認識用
    表現。戻り値は `unknown` で、認識対象外なら `null`。呼び出し側 (ai-recognize)
    が `isRecognitionStroke` / `isRecognitionImage` で形を確認する。これにより
    shape プラグインが ai-recognize ドメイン型を import せずに済む。
  - `debugFields?(shape) => Record<string, unknown>` — debug HUD shapes panel
    用の人間可読フィールドマップ。`serializeForAi` と違い圧縮しない。

  実装した shape プラグインと対応する method:

  | Plugin                    | serializeForAi                                            | serializeForRecognition | debugFields                                     |
  | ------------------------- | --------------------------------------------------------- | ----------------------- | ----------------------------------------------- |
  | `shape-freedraw`          | ✅ pointCount                                             | ✅ stroke               | ✅ pointCount/firstPoint/lastPoint              |
  | `shape-text`              | ✅ text/fontSize                                          | — (null)                | ✅ text/fontSize/fontFamily/isEditing           |
  | `shape-image`             | ✅ srcKind/srcLength/srcOrigin (summary, base64 直送回避) | ✅ image                | ✅ src                                          |
  | `shape-basic` (rectangle) | ✅ cornerRadius                                           | —                       | ✅ cornerRadius                                 |
  | `shape-sticky`            | ✅ text/stickyColor                                       | —                       | ✅ text/fontSize/stickyColor/isEditing          |
  | `shape-connector`         | —                                                         | —                       | ✅ sourceId/targetId/anchors/arrowHead/pathType |

  汎用プラグイン側の切替:
  - `ai-agent/canvas-serializer.ts`: `serializeShape` と `findNearbyLabels` を
    registry 経由 (`registry.get(type).serializeForAi(...)`) に書き換え。
    `(shape as { text? }).text` 等の cast を削除。
  - `ai-copilot/plugin.tsx`: 「直近 10 shape の text を LLM に送る」処理を
    serializeForAi 経由に。書き込み側の cast (suggestion → ShapeData) は
    別軸の課題として OOS で残置。
  - `ai-recognize`: 新規 `contract.ts` に `RecognitionStroke` / `RecognitionImage`
    型と type guard を追加。シリアライザは `stroke-serializer.ts` に改名
    (関数 `serializeStrokesForRecognition`) して registry + type guard 経由に
    切替。
  - `debug-hud/panels/shapes-panel.tsx`: `debugFields` 実装 shape はそれを使い、
    未実装 shape は `KNOWN_KEYS` 補集合で fallback。`KNOWN_KEYS` は常時表示用の
    8 キー (id / type / x / y / width / height / style / rotation) のままで、
    `meta` / `parentId` / `zIndex` / `createdAt` / `updatedAt` は fallback の
    custom セクションに表示される。`x-*` 拡張は startsWith で補集合から除外。

  排除した cast: 9 箇所 (5 ファイル)。書き込み側の `ai-copilot:67,70` は
  `applySuggestion?(partial) => Partial<ShapeData>` のような対称 API として
  別 issue で扱う予定。

  Closes #584.

### Patch Changes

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

- Updated dependencies [673ff7a]
- Updated dependencies [5766fa8]
- Updated dependencies [899b4b2]
- Updated dependencies [f8fee37]
- Updated dependencies [3238756]
- Updated dependencies [2f4f755]
- Updated dependencies [9b64581]
- Updated dependencies [dcc2c10]
  - @edv4h/usketch-connector-anchor@0.2.0
  - @edv4h/usketch-shared@2.0.0
  - @edv4h/usketch-core@1.1.0
  - @edv4h/usketch-canvas-engine@1.1.0
  - @edv4h/usketch-store@2.0.0

## 1.0.0

### Major Changes

- 🎉 Initial stable release — v1.0.0

  uSketch v2 の最初の安定版リリース。MVP 完了基準をすべて満たした状態で公開する。

  ## Highlights
  - **Realtime collaboration** — Cloudflare Durable Objects + Yjs + WebSocket awareness
  - **Offline-first** — y-indexeddb によるローカル永続化、再接続時の自動同期
  - **Pluggable architecture** — 60+ の plugin（shape / tool / sync / AI / presence / export 等）
  - **Presentation mode** — Frame ベースのスライド、edit/present の 2 モード
  - **Export** — PNG / SVG / JSON（Satori + Canvas）
  - **Link sharing & access control** — 公開/限定公開 + role 管理（owner/editor/viewer）
  - **AI-native** — Copilot（ghost shape 提案）/ Chat / Voice / Image 認識

  詳細なリリースノートはルートの `CHANGELOG.md` を参照。

### Patch Changes

- Updated dependencies
  - @edv4h/usketch-canvas-engine@1.0.0
  - @edv4h/usketch-core@1.0.0
  - @edv4h/usketch-shared@1.0.0
  - @edv4h/usketch-store@1.0.0

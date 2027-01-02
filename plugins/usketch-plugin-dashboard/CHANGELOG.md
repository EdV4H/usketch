# @edv4h/usketch-plugin-dashboard

## 0.2.28

### Patch Changes

- Updated dependencies [75943aa]
  - @edv4h/usketch-store@3.16.3

## 0.2.27

### Patch Changes

- Updated dependencies [8ddb6c1]
  - @edv4h/usketch-shared@4.36.0
  - @edv4h/usketch-store@3.16.2

## 0.2.26

### Patch Changes

- Updated dependencies [ecf7938]
- Updated dependencies [96cc840]
  - @edv4h/usketch-shared@4.35.0
  - @edv4h/usketch-store@3.16.1

## 0.2.25

### Patch Changes

- Updated dependencies [546c8b8]
  - @edv4h/usketch-shared@4.34.0
  - @edv4h/usketch-store@3.16.0

## 0.2.24

### Patch Changes

- Updated dependencies [1b665c3]
  - @edv4h/usketch-shared@4.33.0
  - @edv4h/usketch-store@3.15.1

## 0.2.23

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
  - @edv4h/usketch-store@3.15.0

## 0.2.22

### Patch Changes

- Updated dependencies [5dc7d1b]
- Updated dependencies [8d13a3a]
- Updated dependencies [9aa4ddb]
- Updated dependencies [ba2c89c]
  - @edv4h/usketch-shared@4.31.0
  - @edv4h/usketch-store@3.14.0

## 0.2.21

### Patch Changes

- Updated dependencies [3566290]
  - @edv4h/usketch-shared@4.30.0
  - @edv4h/usketch-store@3.13.2

## 0.2.20

### Patch Changes

- Updated dependencies [66e8499]
  - @edv4h/usketch-shared@4.29.0
  - @edv4h/usketch-store@3.13.1

## 0.2.19

### Patch Changes

- Updated dependencies [3d0a677]
  - @edv4h/usketch-shared@4.28.0
  - @edv4h/usketch-store@3.13.0

## 0.2.18

### Patch Changes

- 4817f6b: グリッド表示の層が、描画のたびに全図形を走査して config を探さないようにした（プラグインが追跡している config をストアから O(1) で引く）。ダッシュボードでは、アイテムのドラッグ中にグリッドのマス（最大 300 個の `<rect>`）を毎フレーム描き直さないようにした（グリッド・使っている行数・カメラが変わったときだけ描き直す）。見た目は変わらない。

## 0.2.17

### Patch Changes

- Updated dependencies [ee82044]
- Updated dependencies [98df25b]
- Updated dependencies [e2d6d5e]
  - @edv4h/usketch-shared@4.27.0
  - @edv4h/usketch-store@3.12.2

## 0.2.16

### Patch Changes

- da5df48: Children now move with their parent whenever the dashboard repositions an item (「整列」, enable, column / cell / mode changes, live reflow while dragging, drop snap, and their undo). Previously only the top-level item's `x/y` was written, so a frame's contents stayed behind and a group's children were torn from the group. Which children follow matches the select tool's drag: a container's children, plus any child whose definition opts in via `attachable.follow`.
- Updated dependencies [db5c6f9]
  - @edv4h/usketch-shared@4.26.0
  - @edv4h/usketch-store@3.12.1

## 0.2.15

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
  - @edv4h/usketch-store@3.12.0

## 0.2.14

### Patch Changes

- Updated dependencies [b16cfe8]
- Updated dependencies [d81aad4]
  - @edv4h/usketch-shared@4.24.0
  - @edv4h/usketch-store@3.11.6

## 0.2.13

### Patch Changes

- Updated dependencies [55459fd]
  - @edv4h/usketch-shared@4.23.0
  - @edv4h/usketch-store@3.11.5

## 0.2.12

### Patch Changes

- Updated dependencies [9ffa649]
  - @edv4h/usketch-shared@4.22.0
  - @edv4h/usketch-store@3.11.4

## 0.2.11

### Patch Changes

- Updated dependencies [abc7f44]
  - @edv4h/usketch-shared@4.21.0
  - @edv4h/usketch-store@3.11.3

## 0.2.10

### Patch Changes

- Updated dependencies [df6edda]
  - @edv4h/usketch-shared@4.20.0
  - @edv4h/usketch-store@3.11.2

## 0.2.9

### Patch Changes

- bba8cf1: config（`dashboard-config`）の場所をプラグインが覚えておき、図形の追加・削除・型の変更があったときだけ探し直すようにした。これまではダッシュボードでないボードでも、図形の更新やパンのたびに全図形を走査していたため、ドラッグが「動かす図形数 × ボードの図形数」に比例して重くなっていた。公開 API・保存データの変更なし。
- Updated dependencies [ca67108]
  - @edv4h/usketch-store@3.11.1

## 0.2.8

### Patch Changes

- Updated dependencies [33a4ef2]
- Updated dependencies [157cce0]
  - @edv4h/usketch-store@3.11.0

## 0.2.7

### Patch Changes

- Updated dependencies [2fa13a5]
- Updated dependencies [2fe644e]
- Updated dependencies [6f3ef3b]
- Updated dependencies [9b3a0a1]
  - @edv4h/usketch-shared@4.19.0
  - @edv4h/usketch-store@3.10.0

## 0.2.6

### Patch Changes

- Updated dependencies [1962032]
- Updated dependencies [8cb3482]
  - @edv4h/usketch-shared@4.18.0
  - @edv4h/usketch-store@3.9.2

## 0.2.5

### Patch Changes

- Updated dependencies [dc5d8d1]
  - @edv4h/usketch-shared@4.17.0
  - @edv4h/usketch-store@3.9.1

## 0.2.4

### Patch Changes

- Updated dependencies [bfba838]
  - @edv4h/usketch-shared@4.16.0
  - @edv4h/usketch-store@3.9.0

## 0.2.3

### Patch Changes

- Updated dependencies [38ca865]
- Updated dependencies [b71dd10]
  - @edv4h/usketch-shared@4.15.0
  - @edv4h/usketch-store@3.8.1

## 0.2.2

### Patch Changes

- Updated dependencies [fa69bfb]
- Updated dependencies [f4b7387]
  - @edv4h/usketch-shared@4.14.0
  - @edv4h/usketch-store@3.8.0

## 0.2.1

### Patch Changes

- Updated dependencies [1854e30]
  - @edv4h/usketch-store@3.7.0

## 0.2.0

### Minor Changes

- 5ac520e: feat(dashboard): span 配置 / flow・absolute 切替 / グリッド領域オーバーレイ / ドラッグ確定の改善
  - **アイテムをセルまたぎ（span）で配置**: 各アイテムが自身の width/height に応じて整数セル分を
    占有（大きいものは複数セル）。`packSpans` / `spanOf` / `cellXY` / `targetIndexFromPoint` を追加。
  - **配置モードの切替（flow / absolute）**: `flow` は詰めて並べ替え（sortable）、`absolute` は
    落としたセルにそのまま置き隙間を保持。`packAbsolute` / `cellOfPoint` を追加し、config の `mode`
    で切替（HUD「配置」プルダウン / `DashboardApi.getMode`・`setMode`）。
  - **グリッド領域オーバーレイ**＋**ドロップ先セルのハイライト**: 配置先が空きスペースでも一目で
    分かる。HUD「グリッド表示」でトグル、非ダッシュボードでは自動非表示。
  - **enable 時に原点＋セルを既存アイテムからシード**: 原点をアイテム左上、セルを最小アイテムに
    合わせる（従来はセルが大きすぎて span も整列も見えないことがあった）。
  - **ドラッグ確定を event 駆動に修正**: `canvas:pointerdown/up` に依存せず `shape:updated` /
    `shapes:move-end`＋セトル方式で駆動（シェイプ drag では pointer イベントが届かず、確定が
    選択解除まで遅延していた問題を解消）。自分の書き込みは専用ガードで除外。
  - **セルに合わせる（fit to grid）**: リサイズ時にアイテムサイズを整数セルへスナップ（離した時に
    スナップ＋スナップ先ハイライト）。セル寸法変更時も即リサイズ。
  - **範囲外は自由（freeOutOfRange）トグル**: グリッド列範囲外へドラッグしたアイテムを管理外（自由）
    にする。左端手前へのドロップは解放せず先頭へ差し込む（判定は中心基準）。
  - **スクロール制限（viewportLock）**: Zoom 100% 固定。セル幅=数値なら縦横スクロール、「幅Auto」
    ON ならセル幅とアイテム幅を画面幅へ自動フィット（ウィンドウリサイズ追従）して縦のみスクロール。
    Core の `setViewportConstraint` を利用。
  - **避ける（avoid-on-drop / absolute）**: 占有セルに重ねると相手が最寄りの空きセルへ退避（ドラッグ
    方向へ押し出し、左/上も可）。重なり率しきい値・発火ディレイ（ドウェル）を設定可。ドラッグ中は
    ライブプレビュー、ドロップで確定（本体はスナップ、離すまで非スナップ）。
  - **スライドアニメーション**: 並べ替え/避け/整列の再配置を CSS トランジションで滑らかに（ドラッグ
    本体は除外）。`data-shape-id`（dom-renderer）を利用。
  - **既定設定**: 新規ダッシュボードの既定を「配置=そのまま / 幅Auto=ON / セルに合わせる=ON /
    避ける=ON / 範囲外は自由=OFF / スクロール制限=ON」に。
  - サービス API（`DashboardApi`）と HUD 設定を上記に合わせて拡張。

### Patch Changes

- Updated dependencies [85b766e]
  - @edv4h/usketch-shared@4.13.0
  - @edv4h/usketch-store@3.6.0

## 0.1.0

### Minor Changes

- 7f81402: feat(dashboard): Canvas 全体を sortable なグリッドにする新プラグインを追加

  適用したボードをダッシュボード化し、トップレベルの任意の既存 Shape をグリッドの
  アイテムとしてセルにスナップ整列する。1つをドラッグして差し込むと他アイテムが
  ライブでリフローする（sortable）。
  - 設定（列数/セルサイズ/間隔/余白/原点）はデータのみの `dashboard-config`
    シングルトン Shape に保存され、Yjs 同期・Undo に自然に乗る
  - 並び順は幾何から導出（row-major の reading order）。`order[]` を持たず、
    位置が同期されれば順序も同期・リロード安定
  - during-drag reflow はドラッグ中の Shape を触らず、他アイテムのみ rAF スロットルで
    再パック。ドロップ時に 1 つの undoable command で確定
  - 操作は純関数（`grid.ts` / `order.ts`）として公開し、runtime・サービス・HUD が
    同じ経路を通る。ホスト向け API は `dashboardService`（`ctx.services`）で公開
  - HUD に「ダッシュボード化 / 解除 / 整列」アクションと設定グループを登録

  `apps/web` では `autoCreate: false` で登録し、メインボードを勝手にグリッド化せず
  HUD の「ダッシュボード化」で opt-in する。

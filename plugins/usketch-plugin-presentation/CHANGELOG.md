# @edv4h/usketch-plugin-presentation

## 2.7.1

### Patch Changes

- Updated dependencies [75943aa]
  - @edv4h/usketch-store@3.16.3

## 2.7.0

### Minor Changes

- 8ddb6c1: **破壊的変更**: プラグインとコアのキーは推奨値になり、既定ではどの操作にもキーが付かなくなった。キーはホストが選ぶ。
  
  今までと同じキーを使うには、プリセットを渡す:
  
  ```ts
  import { createApp, RECOMMENDED_KEYMAP_PRESET } from "@edv4h/usketch-core";
  
  createApp({ store, plugins, keymap: { preset: RECOMMENDED_KEYMAP_PRESET } });
  ```
  
  - `KeymapPreset`（`{ id, label?, suggested?, keys? }`）で自分の一式を作れる。`keymap.setPreset()` / `getPreset()` で実行中に切り替えられ、閲覧者の付け替えは変わらない。
  - ホストが直接登録したキー、`createApp({ keymap: { keys } })`、プラグインのオプションで渡したキーは、プリセットなしで効く。プラグインはオプション由来のキーに `keysFrom: "host"` を付ける。
  - `KeyBinding.suggestedKeys` で推奨キーを読める。
  - 自前で keydown を見ていたキーを keymap に移した: Control HUD の表示切替（`` ` ``）、コマンドパレット（`/` と `Mod+K`）、発表の Space / PageUp / PageDown。ホストが `app.shortcuts.handleKeyDown` に渡した keydown で動く。発表のキーは発表中だけ効き、ほかの操作より優先する。
  - Control HUD は、表示切替のキーがないときは画面下の案内を押して開ける。

### Patch Changes

- Updated dependencies [8ddb6c1]
  - @edv4h/usketch-shared@4.36.0
  - @edv4h/usketch-store@3.16.2

## 2.6.11

### Patch Changes

- 3916405: Presentation edit mode: moving or editing a shape now rebuilds only the slide thumbnails that the shape was or is over, instead of every thumbnail on each change (the sidebar's thumbnails are memoised).

## 2.6.10

### Patch Changes

- Updated dependencies [ecf7938]
- Updated dependencies [96cc840]
  - @edv4h/usketch-shared@4.35.0
  - @edv4h/usketch-store@3.16.1

## 2.6.9

### Patch Changes

- Updated dependencies [546c8b8]
  - @edv4h/usketch-shared@4.34.0
  - @edv4h/usketch-store@3.16.0

## 2.6.8

### Patch Changes

- Updated dependencies [1b665c3]
  - @edv4h/usketch-shared@4.33.0
  - @edv4h/usketch-store@3.15.1

## 2.6.7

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

## 2.6.6

### Patch Changes

- 5dc7d1b: Rotated shapes are now hit, selected, snapped and dropped into where they are drawn. Snapping compares the bounds of each rotated shape's turned outline (moving and target), never snaps a rotation, and skips the resize of a rotated shape. The marquee tests a rotated shape's drawn outline (contain: all corners; intersect: separating-axis). Auto-attach (frames, attachable stickers) and the drop-target highlight treat a rotated container as its turned box, and the highlight is drawn rotated. The frame, counter, timer, board portal, community region, croupier table/seat, voice notes, open slide, community chat and freedraw shapes now hit-test with `withRotation`, and sticky/text start editing on a double-click anywhere on a rotated note. New in `@edv4h/usketch-shared`: `getShapeCorners`, `getShapeWorldAABB`, `rectIntersectsShape`, `shapeBoxContainsPoint`.
- Updated dependencies [5dc7d1b]
- Updated dependencies [8d13a3a]
- Updated dependencies [9aa4ddb]
- Updated dependencies [ba2c89c]
  - @edv4h/usketch-shared@4.31.0
  - @edv4h/usketch-store@3.14.0

## 2.6.5

### Patch Changes

- Updated dependencies [3566290]
  - @edv4h/usketch-shared@4.30.0
  - @edv4h/usketch-store@3.13.2

## 2.6.4

### Patch Changes

- Updated dependencies [66e8499]
  - @edv4h/usketch-shared@4.29.0
  - @edv4h/usketch-store@3.13.1

## 2.6.3

### Patch Changes

- Updated dependencies [3d0a677]
  - @edv4h/usketch-shared@4.28.0
  - @edv4h/usketch-store@3.13.0

## 2.6.2

### Patch Changes

- Updated dependencies [ee82044]
- Updated dependencies [98df25b]
- Updated dependencies [e2d6d5e]
  - @edv4h/usketch-shared@4.27.0
  - @edv4h/usketch-store@3.12.2

## 2.6.1

### Patch Changes

- Updated dependencies [db5c6f9]
  - @edv4h/usketch-shared@4.26.0
  - @edv4h/usketch-store@3.12.1

## 2.6.0

### Minor Changes

- 3467f1e: マルチページ:
  
  - presentation: `pages` オプション（`hasPage` / `goToPage` / `pageLabel`）を追加。発表で最後のスライドの次は次のページの先頭へ、最初のスライドの前は前のページの最後へ移る。発表のバーに今のページ名を出す。ページをまたぐ処理は `stepPresentation` などの純関数として export する。
  - export: `pages` オプション（`list` / `loadShapes`）を追加。HUD に「Export PNG / SVG / JSON（全ページ）」が出て、全ページを 1 枚の画像（ページを縦に並べ、ページ名の見出し付き）や、ページごとの JSON に書き出す。`buildPagesSvg` / `exportPagesCanvas` / `exportPagesJson` も export する。

### Patch Changes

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

## 2.5.10

### Patch Changes

- Updated dependencies [b16cfe8]
- Updated dependencies [d81aad4]
  - @edv4h/usketch-shared@4.24.0
  - @edv4h/usketch-store@3.11.6

## 2.5.9

### Patch Changes

- Updated dependencies [55459fd]
  - @edv4h/usketch-shared@4.23.0
  - @edv4h/usketch-store@3.11.5

## 2.5.8

### Patch Changes

- Updated dependencies [9ffa649]
  - @edv4h/usketch-shared@4.22.0
  - @edv4h/usketch-store@3.11.4

## 2.5.7

### Patch Changes

- Updated dependencies [abc7f44]
  - @edv4h/usketch-shared@4.21.0
  - @edv4h/usketch-store@3.11.3

## 2.5.6

### Patch Changes

- Updated dependencies [df6edda]
  - @edv4h/usketch-shared@4.20.0
  - @edv4h/usketch-store@3.11.2

## 2.5.5

### Patch Changes

- b3f0ae6: どこからも import されていない旧スライド一覧パネル `slide-outline-panel.tsx` を削除。スライド一覧は `present-edit-overlay` のサムネ一覧に置き換わっており、パッケージの公開 export にも含まれていなかったため、挙動・公開 API の変化はなし。
- 2ef9a65: プレゼン編集モードのスライドサムネを、図形の追加・更新・削除・重なり順の初期化のときだけ作り直すようにした。スライド移動のアニメーション・パン・選択の切替のたびに全スライドのサムネを作り直さない。
- Updated dependencies [ca67108]
  - @edv4h/usketch-store@3.11.1

## 2.5.4

### Patch Changes

- Updated dependencies [33a4ef2]
- Updated dependencies [157cce0]
  - @edv4h/usketch-store@3.11.0

## 2.5.3

### Patch Changes

- Updated dependencies [2fa13a5]
- Updated dependencies [2fe644e]
- Updated dependencies [6f3ef3b]
- Updated dependencies [9b3a0a1]
  - @edv4h/usketch-shared@4.19.0
  - @edv4h/usketch-store@3.10.0

## 2.5.2

### Patch Changes

- Updated dependencies [1962032]
- Updated dependencies [8cb3482]
  - @edv4h/usketch-shared@4.18.0
  - @edv4h/usketch-store@3.9.2

## 2.5.1

### Patch Changes

- 828ae0f: ホストがスライド一覧のサムネイルなどで同じデッキ Shape を複数描いていると、デッキの文字を押した瞬間に中身の編集が終わってしまう問題を直す。編集を終える「デッキの外を押した」判定を、描画ごとではなく同じ Shape のどの描画の内側でもないときに限る。

## 2.5.0

### Minor Changes

- 2ddb996: open-slide デッキの中身をボード上で書き換えられるようにする。デッキのページで `OpenSlideText` に囲んだ文字は、デッキをダブルクリックするとその場で編集でき、配色 3 色も差し替えられる。差し替えは Shape の `overrides` に保存され、undo できる。`OpenSlideApi` に `beginEdit` / `endEdit` / `setPalette` / `resetOverrides` などを足し、「デッキの中身を編集」「デッキを元の内容に戻す」アクションを登録する。

## 2.4.0

### Minor Changes

- 90eca0b: feat(presentation): open-slide のデッキを置ける `open-slide` Shape を追加。`createPresentationPlugin({ openSlide: { decks } })` で有効化し、発表では →/Space でデッキ内のページを送ってから次のスライドへ進む。`SlideNavigator` にスライド内ステップ (`getStepCount` / `getCurrentStep` / `hasNext` / `hasPrev`) を追加。

### Patch Changes

- Updated dependencies [dc5d8d1]
  - @edv4h/usketch-shared@4.17.0
  - @edv4h/usketch-store@3.9.1

## 2.3.8

### Patch Changes

- Updated dependencies [bfba838]
  - @edv4h/usketch-shared@4.16.0
  - @edv4h/usketch-store@3.9.0

## 2.3.7

### Patch Changes

- Updated dependencies [38ca865]
- Updated dependencies [b71dd10]
  - @edv4h/usketch-shared@4.15.0
  - @edv4h/usketch-store@3.8.1

## 2.3.6

### Patch Changes

- Updated dependencies [fa69bfb]
- Updated dependencies [f4b7387]
  - @edv4h/usketch-shared@4.14.0
  - @edv4h/usketch-store@3.8.0

## 2.3.5

### Patch Changes

- Updated dependencies [1854e30]
  - @edv4h/usketch-store@3.7.0

## 2.3.4

### Patch Changes

- Updated dependencies [85b766e]
  - @edv4h/usketch-shared@4.13.0
  - @edv4h/usketch-store@3.6.0

## 2.3.3

### Patch Changes

- Updated dependencies [102a284]
  - @edv4h/usketch-shared@4.12.0
  - @edv4h/usketch-store@3.5.4

## 2.3.2

### Patch Changes

- Updated dependencies [5e301c0]
  - @edv4h/usketch-shared@4.11.0
  - @edv4h/usketch-store@3.5.3

## 2.3.1

### Patch Changes

- Updated dependencies [9747462]
  - @edv4h/usketch-shared@4.10.0
  - @edv4h/usketch-store@3.5.2

## 2.3.0

### Minor Changes

- 92297ee: `SlideNavigator` / `createPresentationPlugin` に `fitPadding` オプションを追加。

  `gotoIndex` の `store.fitToBounds` に渡す余白 (px) をホストから指定できる (省略時は従来どおり 40)。発表でスライドを画角いっぱい (上下または左右が画角の端に接する) に収めたいときは `fitPadding: 0` を渡す。余白 0 で生じるレターボックスは `mask` で暗転できる。

## 2.2.1

### Patch Changes

- Updated dependencies [bba174a]
  - @edv4h/usketch-shared@4.9.0
  - @edv4h/usketch-store@3.5.1

## 2.2.0

### Minor Changes

- b042238: `PresentModeOverlay` / `createPresentationPlugin` に発表オーバーレイの拡張を追加。
  - **`onExit`**: 発表を抜ける処理をホストから注入できる（`PresentModeOverlay` の `onExit` prop / `createPresentationPlugin` の `onExit` option）。省略時は従来どおり URL クエリ (`?mode=edit`) を書き換える。これまで終了ボタンは URL 駆動固定で、state 駆動のホストではクリックしても抜けられなかったのを解消。
  - **`mask`**: 発表中に現スライド（画角）以外の Canvas を暗幕で隠すマスクを追加。オーバーレイ内のトグルボタンで ON/OFF でき、`mask` prop/option でその初期値を渡せる。viewport のアニメーションにも追従する。
  - `SlideNavigator` に `getCurrentBounds()`（現スライドの world 矩形）と `getStore()`（ホスト overlay が viewport 取得/購読に使う）を追加。

## 2.1.0

### Minor Changes

- f253056: `SlideNavigator` / `createPresentationPlugin` に `isSlide` 述語を注入できるように。省略時は従来どおり Frame シェイプをスライドとして扱うが、`(shape) => boolean` を渡すことで「スライド指定した Frame だけ」や専用の画角 shape をスライドとして扱えるようになった（`SlideNavigatorOptions` / `IsSlide` 型を export）。あわせて `createPresentationPlugin` に `renderEditUI?: boolean`（既定 true）を追加し、`false` にすると edit モードのスライド一覧オーバーレイを抑止して present モードのオーバーレイとショートカットだけをホストから流用できる。ホストが独自 present UI を組めるよう `PresentModeOverlay` も export。

## 2.0.9

### Patch Changes

- Updated dependencies [6c6702b]
  - @edv4h/usketch-shared@4.8.0
  - @edv4h/usketch-store@3.5.0

## 2.0.8

### Patch Changes

- Updated dependencies [359d732]
  - @edv4h/usketch-shared@4.7.0
  - @edv4h/usketch-store@3.4.1

## 2.0.7

### Patch Changes

- Updated dependencies [a2cf227]
- Updated dependencies [759e7be]
- Updated dependencies [4764580]
  - @edv4h/usketch-shared@4.6.0
  - @edv4h/usketch-store@3.4.0

## 2.0.6

### Patch Changes

- Updated dependencies [8c1df08]
- Updated dependencies [1b75eb1]
- Updated dependencies [c7ff8d9]
  - @edv4h/usketch-shared@4.5.0
  - @edv4h/usketch-store@3.3.1

## 2.0.5

### Patch Changes

- Updated dependencies [a7b3e78]
  - @edv4h/usketch-shared@4.4.0
  - @edv4h/usketch-store@3.3.0

## 2.0.4

### Patch Changes

- Updated dependencies [05b6e0b]
  - @edv4h/usketch-shared@4.3.0
  - @edv4h/usketch-store@3.2.0

## 2.0.3

### Patch Changes

- Updated dependencies [8d341b3]
  - @edv4h/usketch-shared@4.2.0
  - @edv4h/usketch-store@3.1.0

## 2.0.2

### Patch Changes

- Updated dependencies [3e53816]
  - @edv4h/usketch-shared@4.1.0
  - @edv4h/usketch-store@3.0.1

## 2.0.1

### Patch Changes

- Updated dependencies [fa92cf8]
- Updated dependencies [ad8e01d]
  - @edv4h/usketch-shared@4.0.0
  - @edv4h/usketch-store@3.0.0

## 2.0.0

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
  - @edv4h/usketch-store@2.0.1

## 1.0.1

### Patch Changes

- Updated dependencies [5766fa8]
- Updated dependencies [899b4b2]
- Updated dependencies [f8fee37]
- Updated dependencies [3238756]
- Updated dependencies [2f4f755]
- Updated dependencies [9b64581]
- Updated dependencies [dcc2c10]
  - @edv4h/usketch-shared@2.0.0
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
  - @edv4h/usketch-shared@1.0.0
  - @edv4h/usketch-store@1.0.0

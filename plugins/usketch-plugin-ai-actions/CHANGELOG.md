# @edv4h/usketch-plugin-ai-actions

## 2.1.34

### Patch Changes

- Updated dependencies [8ddb6c1]
  - @edv4h/usketch-shared@4.36.0
  - @edv4h/usketch-canvas-engine@1.8.10
  - @edv4h/usketch-plugin-ai-agent@3.1.12

## 2.1.33

### Patch Changes

- Updated dependencies [ecf7938]
- Updated dependencies [96cc840]
  - @edv4h/usketch-shared@4.35.0
  - @edv4h/usketch-canvas-engine@1.8.9
  - @edv4h/usketch-plugin-ai-agent@3.1.11

## 2.1.32

### Patch Changes

- Updated dependencies [546c8b8]
  - @edv4h/usketch-shared@4.34.0
  - @edv4h/usketch-canvas-engine@1.8.8
  - @edv4h/usketch-plugin-ai-agent@3.1.10

## 2.1.31

### Patch Changes

- Updated dependencies [1b665c3]
  - @edv4h/usketch-shared@4.33.0
  - @edv4h/usketch-canvas-engine@1.8.7
  - @edv4h/usketch-plugin-ai-agent@3.1.9

## 2.1.30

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
  - @edv4h/usketch-canvas-engine@1.8.6
  - @edv4h/usketch-plugin-ai-agent@3.1.8

## 2.1.29

### Patch Changes

- Updated dependencies [5dc7d1b]
- Updated dependencies [8d13a3a]
- Updated dependencies [9aa4ddb]
- Updated dependencies [ba2c89c]
  - @edv4h/usketch-shared@4.31.0
  - @edv4h/usketch-canvas-engine@1.8.5
  - @edv4h/usketch-plugin-ai-agent@3.1.7

## 2.1.28

### Patch Changes

- Updated dependencies [3566290]
  - @edv4h/usketch-shared@4.30.0
  - @edv4h/usketch-canvas-engine@1.8.4
  - @edv4h/usketch-plugin-ai-agent@3.1.6

## 2.1.27

### Patch Changes

- Updated dependencies [66e8499]
  - @edv4h/usketch-shared@4.29.0
  - @edv4h/usketch-canvas-engine@1.8.3
  - @edv4h/usketch-plugin-ai-agent@3.1.5

## 2.1.26

### Patch Changes

- Updated dependencies [3d0a677]
  - @edv4h/usketch-shared@4.28.0
  - @edv4h/usketch-canvas-engine@1.8.2
  - @edv4h/usketch-plugin-ai-agent@3.1.4

## 2.1.25

### Patch Changes

- Updated dependencies [ba27be4]
  - @edv4h/usketch-canvas-engine@1.8.1

## 2.1.24

### Patch Changes

- Updated dependencies [ee82044]
- Updated dependencies [98df25b]
- Updated dependencies [e2d6d5e]
  - @edv4h/usketch-shared@4.27.0
  - @edv4h/usketch-canvas-engine@1.8.0
  - @edv4h/usketch-plugin-ai-agent@3.1.3

## 2.1.23

### Patch Changes

- Updated dependencies [db5c6f9]
- Updated dependencies [db5c6f9]
  - @edv4h/usketch-canvas-engine@1.7.0
  - @edv4h/usketch-shared@4.26.0
  - @edv4h/usketch-plugin-ai-agent@3.1.2

## 2.1.22

### Patch Changes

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
  - @edv4h/usketch-canvas-engine@1.6.0
  - @edv4h/usketch-plugin-ai-agent@3.1.1

## 2.1.21

### Patch Changes

- Updated dependencies [b16cfe8]
- Updated dependencies [d81aad4]
- Updated dependencies [1cd5107]
  - @edv4h/usketch-shared@4.24.0
  - @edv4h/usketch-plugin-ai-agent@3.1.0
  - @edv4h/usketch-canvas-engine@1.5.12

## 2.1.20

### Patch Changes

- Updated dependencies [735c4b4]
  - @edv4h/usketch-canvas-engine@1.5.11

## 2.1.19

### Patch Changes

- Updated dependencies [55459fd]
  - @edv4h/usketch-shared@4.23.0
  - @edv4h/usketch-canvas-engine@1.5.10
  - @edv4h/usketch-plugin-ai-agent@3.0.24

## 2.1.18

### Patch Changes

- Updated dependencies [9ffa649]
  - @edv4h/usketch-shared@4.22.0
  - @edv4h/usketch-canvas-engine@1.5.9
  - @edv4h/usketch-plugin-ai-agent@3.0.23

## 2.1.17

### Patch Changes

- Updated dependencies [abc7f44]
  - @edv4h/usketch-shared@4.21.0
  - @edv4h/usketch-canvas-engine@1.5.8
  - @edv4h/usketch-plugin-ai-agent@3.0.22

## 2.1.16

### Patch Changes

- Updated dependencies [df6edda]
  - @edv4h/usketch-shared@4.20.0
  - @edv4h/usketch-canvas-engine@1.5.7
  - @edv4h/usketch-plugin-ai-agent@3.0.21

## 2.1.15

### Patch Changes

- Updated dependencies [f9702b7]
- Updated dependencies [ca67108]
- Updated dependencies [a5dcd43]
  - @edv4h/usketch-canvas-engine@1.5.6

## 2.1.14

### Patch Changes

- Updated dependencies [2fa13a5]
- Updated dependencies [2fe644e]
  - @edv4h/usketch-shared@4.19.0
  - @edv4h/usketch-canvas-engine@1.5.5
  - @edv4h/usketch-plugin-ai-agent@3.0.20

## 2.1.13

### Patch Changes

- Updated dependencies [1962032]
- Updated dependencies [8cb3482]
  - @edv4h/usketch-shared@4.18.0
  - @edv4h/usketch-canvas-engine@1.5.4
  - @edv4h/usketch-plugin-ai-agent@3.0.19

## 2.1.12

### Patch Changes

- Updated dependencies [dc5d8d1]
  - @edv4h/usketch-shared@4.17.0
  - @edv4h/usketch-canvas-engine@1.5.3
  - @edv4h/usketch-plugin-ai-agent@3.0.18

## 2.1.11

### Patch Changes

- Updated dependencies [bfba838]
  - @edv4h/usketch-shared@4.16.0
  - @edv4h/usketch-plugin-ai-agent@3.0.17
  - @edv4h/usketch-canvas-engine@1.5.2

## 2.1.10

### Patch Changes

- Updated dependencies [38ca865]
- Updated dependencies [b71dd10]
  - @edv4h/usketch-shared@4.15.0
  - @edv4h/usketch-canvas-engine@1.5.1
  - @edv4h/usketch-plugin-ai-agent@3.0.16

## 2.1.9

### Patch Changes

- Updated dependencies [fa69bfb]
- Updated dependencies [f4b7387]
  - @edv4h/usketch-shared@4.14.0
  - @edv4h/usketch-canvas-engine@1.5.0
  - @edv4h/usketch-plugin-ai-agent@3.0.15

## 2.1.8

### Patch Changes

- Updated dependencies [85b766e]
  - @edv4h/usketch-shared@4.13.0
  - @edv4h/usketch-canvas-engine@1.4.1
  - @edv4h/usketch-plugin-ai-agent@3.0.14

## 2.1.7

### Patch Changes

- Updated dependencies [102a284]
  - @edv4h/usketch-canvas-engine@1.4.0
  - @edv4h/usketch-shared@4.12.0
  - @edv4h/usketch-plugin-ai-agent@3.0.13

## 2.1.6

### Patch Changes

- Updated dependencies [5e301c0]
  - @edv4h/usketch-shared@4.11.0
  - @edv4h/usketch-canvas-engine@1.3.5
  - @edv4h/usketch-plugin-ai-agent@3.0.12

## 2.1.5

### Patch Changes

- Updated dependencies [9747462]
  - @edv4h/usketch-shared@4.10.0
  - @edv4h/usketch-canvas-engine@1.3.4
  - @edv4h/usketch-plugin-ai-agent@3.0.11

## 2.1.4

### Patch Changes

- Updated dependencies [bba174a]
  - @edv4h/usketch-shared@4.9.0
  - @edv4h/usketch-canvas-engine@1.3.3
  - @edv4h/usketch-plugin-ai-agent@3.0.10

## 2.1.3

### Patch Changes

- Updated dependencies [6c6702b]
  - @edv4h/usketch-shared@4.8.0
  - @edv4h/usketch-canvas-engine@1.3.2
  - @edv4h/usketch-plugin-ai-agent@3.0.9

## 2.1.2

### Patch Changes

- Updated dependencies [359d732]
  - @edv4h/usketch-shared@4.7.0
  - @edv4h/usketch-canvas-engine@1.3.1
  - @edv4h/usketch-plugin-ai-agent@3.0.8

## 2.1.1

### Patch Changes

- Updated dependencies [a2cf227]
- Updated dependencies [759e7be]
- Updated dependencies [4764580]
  - @edv4h/usketch-shared@4.6.0
  - @edv4h/usketch-canvas-engine@1.3.0
  - @edv4h/usketch-plugin-ai-agent@3.0.7

## 2.1.0

### Minor Changes

- e9b9ea8: 選択追従のフローティング ActionBar（✨ Tidy / 🏷 Label / ✍ Recognize / 💬 Comment / ⌨ Ask AI）を撤去し、すべて Control HUD の Action に統合。Tidy/Label/Recognize/Ask AI は **AI** グループ、Comment は **Collab** グループ。`isEnabled` は選択状態（Recognize は freedraw/image のみ）に連動。実処理は従来どおり別プラグイン（ai-agent / ai-recognize / comments）が担当し、trigger のみを HUD に寄せた。ホストアプリに追従 UI を足さなくても操作できる。

### Patch Changes

- Updated dependencies [8c1df08]
- Updated dependencies [1b75eb1]
- Updated dependencies [c7ff8d9]
  - @edv4h/usketch-shared@4.5.0
  - @edv4h/usketch-canvas-engine@1.2.1
  - @edv4h/usketch-plugin-ai-agent@3.0.6

## 2.0.5

### Patch Changes

- Updated dependencies [a7b3e78]
  - @edv4h/usketch-shared@4.4.0
  - @edv4h/usketch-canvas-engine@1.2.0
  - @edv4h/usketch-plugin-ai-agent@3.0.5

## 2.0.4

### Patch Changes

- Updated dependencies [05b6e0b]
  - @edv4h/usketch-shared@4.3.0
  - @edv4h/usketch-canvas-engine@1.1.5
  - @edv4h/usketch-plugin-ai-agent@3.0.4

## 2.0.3

### Patch Changes

- Updated dependencies [8d341b3]
  - @edv4h/usketch-shared@4.2.0
  - @edv4h/usketch-canvas-engine@1.1.4
  - @edv4h/usketch-plugin-ai-agent@3.0.3

## 2.0.2

### Patch Changes

- Updated dependencies [3e53816]
  - @edv4h/usketch-shared@4.1.0
  - @edv4h/usketch-canvas-engine@1.1.3
  - @edv4h/usketch-plugin-ai-agent@3.0.2

## 2.0.1

### Patch Changes

- Updated dependencies [fa92cf8]
- Updated dependencies [ad8e01d]
  - @edv4h/usketch-shared@4.0.0
  - @edv4h/usketch-canvas-engine@1.1.2
  - @edv4h/usketch-plugin-ai-agent@3.0.1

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
  - @edv4h/usketch-plugin-ai-agent@3.0.0
  - @edv4h/usketch-canvas-engine@1.1.1

## 1.0.1

### Patch Changes

- Updated dependencies [5766fa8]
- Updated dependencies [899b4b2]
- Updated dependencies [3238756]
- Updated dependencies [2f4f755]
- Updated dependencies [9b64581]
- Updated dependencies [dcc2c10]
  - @edv4h/usketch-shared@2.0.0
  - @edv4h/usketch-canvas-engine@1.1.0
  - @edv4h/usketch-plugin-ai-agent@2.0.0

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
  - @edv4h/usketch-shared@1.0.0
  - @edv4h/usketch-plugin-ai-agent@1.0.0

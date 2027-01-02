# @edv4h/usketch-plugin-window-system

## 0.4.1

### Patch Changes

- Updated dependencies [75943aa]
  - @edv4h/usketch-store@3.16.3

## 0.4.0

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

## 0.3.11

### Patch Changes

- Updated dependencies [ecf7938]
- Updated dependencies [96cc840]
  - @edv4h/usketch-shared@4.35.0
  - @edv4h/usketch-store@3.16.1

## 0.3.10

### Patch Changes

- Updated dependencies [546c8b8]
  - @edv4h/usketch-shared@4.34.0
  - @edv4h/usketch-store@3.16.0

## 0.3.9

### Patch Changes

- Updated dependencies [1b665c3]
  - @edv4h/usketch-shared@4.33.0
  - @edv4h/usketch-store@3.15.1

## 0.3.8

### Patch Changes

- Updated dependencies [61ee9e6]
- Updated dependencies [56a137e]
  - @edv4h/usketch-shared@4.32.0
  - @edv4h/usketch-store@3.15.0

## 0.3.7

### Patch Changes

- Updated dependencies [5dc7d1b]
- Updated dependencies [8d13a3a]
- Updated dependencies [9aa4ddb]
- Updated dependencies [ba2c89c]
  - @edv4h/usketch-shared@4.31.0
  - @edv4h/usketch-store@3.14.0

## 0.3.6

### Patch Changes

- Updated dependencies [3566290]
  - @edv4h/usketch-shared@4.30.0
  - @edv4h/usketch-store@3.13.2

## 0.3.5

### Patch Changes

- Updated dependencies [66e8499]
  - @edv4h/usketch-shared@4.29.0
  - @edv4h/usketch-store@3.13.1

## 0.3.4

### Patch Changes

- Updated dependencies [3d0a677]
  - @edv4h/usketch-shared@4.28.0
  - @edv4h/usketch-store@3.13.0

## 0.3.3

### Patch Changes

- Updated dependencies [ee82044]
- Updated dependencies [98df25b]
- Updated dependencies [e2d6d5e]
  - @edv4h/usketch-shared@4.27.0
  - @edv4h/usketch-store@3.12.2

## 0.3.2

### Patch Changes

- Updated dependencies [db5c6f9]
  - @edv4h/usketch-shared@4.26.0
  - @edv4h/usketch-store@3.12.1

## 0.3.1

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

## 0.3.0

### Minor Changes

- 6db00b3: Character, Mode 7 and window-system keys are now keymap bindings (`ctx.keymap`), so overlaps with other plugins show up in `keymap.getConflicts()` and hosts can set them with `createApp({ keymap: { keys } })`.
  
  - Character: the movement, drift and jump keys are `"hold"` bindings (`CHARACTER_KEY_IDS`, e.g. `usketch-plugin-character:jump`), with the plugin's `keys` as defaults. While the character is on they sit above tool shortcuts and Mode 7's camera height keys (`CHARACTER_KEY_PRIORITY`: movement, then drift, then jump), and a key the keymap gives to someone else is left alone. `setKeys` / `resetKeys` / `getDefaultKeys` / `onKeysChange` now go through the keymap (a viewer's saved keys are applied on top of the host's), so rebinding in the keymap updates the HUD's key settings too.
  - Mode 7: the camera height keys are `"hold"` bindings `HEIGHT_KEY_IDS` (`usketch-plugin-mode7:camera-up` / `camera-down`, priority `HEIGHT_KEY_PRIORITY` = 10) that only count while the 3D view is on and no follower drives the height. `getHeightKeys` / `setHeightKeys` are deprecated wrappers. Every action is a binding `usketch-plugin-mode7:<action>` (no keys by default); the `shortcuts` option is deprecated.
  - Window system: every action is a binding `usketch-plugin-window-system:<action>`, taking its keys (default `Alt+Arrow` / `Alt+Shift+Arrow`) only on a window board; the `shortcuts` option is deprecated.
  
  Hosts without a keymap (older `@edv4h/usketch-core`) keep the previous behaviour.

### Patch Changes

- Updated dependencies [b16cfe8]
- Updated dependencies [d81aad4]
  - @edv4h/usketch-shared@4.24.0
  - @edv4h/usketch-store@3.11.6

## 0.2.12

### Patch Changes

- Updated dependencies [55459fd]
  - @edv4h/usketch-shared@4.23.0
  - @edv4h/usketch-store@3.11.5

## 0.2.11

### Patch Changes

- Updated dependencies [9ffa649]
  - @edv4h/usketch-shared@4.22.0
  - @edv4h/usketch-store@3.11.4

## 0.2.10

### Patch Changes

- Updated dependencies [abc7f44]
  - @edv4h/usketch-shared@4.21.0
  - @edv4h/usketch-store@3.11.3

## 0.2.9

### Patch Changes

- Updated dependencies [df6edda]
  - @edv4h/usketch-shared@4.20.0
  - @edv4h/usketch-store@3.11.2

## 0.2.8

### Patch Changes

- Updated dependencies [ca67108]
  - @edv4h/usketch-store@3.11.1

## 0.2.7

### Patch Changes

- Updated dependencies [33a4ef2]
- Updated dependencies [157cce0]
  - @edv4h/usketch-store@3.11.0

## 0.2.6

### Patch Changes

- Updated dependencies [2fa13a5]
- Updated dependencies [2fe644e]
- Updated dependencies [6f3ef3b]
- Updated dependencies [9b3a0a1]
  - @edv4h/usketch-shared@4.19.0
  - @edv4h/usketch-store@3.10.0

## 0.2.5

### Patch Changes

- Updated dependencies [1962032]
- Updated dependencies [8cb3482]
  - @edv4h/usketch-shared@4.18.0
  - @edv4h/usketch-store@3.9.2

## 0.2.4

### Patch Changes

- Updated dependencies [dc5d8d1]
  - @edv4h/usketch-shared@4.17.0
  - @edv4h/usketch-store@3.9.1

## 0.2.3

### Patch Changes

- Updated dependencies [bfba838]
  - @edv4h/usketch-shared@4.16.0
  - @edv4h/usketch-store@3.9.0

## 0.2.2

### Patch Changes

- Updated dependencies [38ca865]
- Updated dependencies [b71dd10]
  - @edv4h/usketch-shared@4.15.0
  - @edv4h/usketch-store@3.8.1

## 0.2.1

### Patch Changes

- Updated dependencies [fa69bfb]
- Updated dependencies [f4b7387]
  - @edv4h/usketch-shared@4.14.0
  - @edv4h/usketch-store@3.8.0

## 0.2.0

### Minor Changes

- 234a36b: feat(window-system): Canvas をブラウザ常駐のウィンドウシステムにするプラグインを追加

  `@edv4h/usketch-plugin-window-system` を新規追加。トップレベル shape を「ウィンドウ」として扱い、
  2 つの責務を持つ:
  - **画角固定 (viewport lock)** — カメラを 100% / 原点に固定し Canvas を固定スクリーン化。
  - **配置モード切替** — 自由配置 (`free`) ⇄ タイル (`tile`, **i3 / sway 風ツリー**)。

  タイルは固定スクリーン矩形を n-ary の split コンテナ（`h`/`v`）＋ leaf の木で再帰分割する純粋な
  モデル（`tile-tree.ts`）で、木は config shape に JSON 永続化するため同期（Yjs）と Undo は shape 経由で
  無料。各操作（`focus`/`move`/`split`/`resize`/`fullscreen`/`retile` ほか）は **イベント emit ＋ HUD
  ボタン ＋ キーボードショートカット ＋ サービス API** の 4 経路で公開し、キーボード操作可能にした。
  - フォーカスは算出矩形で隣を選ぶ**幾何的**移動で、木構造から独立して堅牢。
  - ショートカット既定はクロスプラットフォームで安全な矢印ベース（フォーカス=`Alt+矢印`、
    移動=`Alt+Shift+矢印`）。共有レジストリが `event.key` で照合し macOS で Option+英字が別文字へ
    合成されるため、英字系は既定を持たず `shortcuts` オプションで任意に割当/無効化できる。
  - タイルの隙間は 2 種類設定可能: `gap`(窓間=inner) と `padding`(画面端との外側余白=outer)。
    全画面表示は両者を無視して画面いっぱい。
  - `createWindowSystemPlugin(options?)`（`autoEnable`/`mode`/`viewportLock`/`gap`/`padding`/
    `defaultSplit`/`shortcuts`）。既定 `autoEnable:false`（メインボードを勝手に変換しない、HUD「ウィンドウ化」で opt-in）。
  - apps/web に `autoEnable:false` で登録（dashboard と同じく container/free-position の後）。

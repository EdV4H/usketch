---
"@edv4h/usketch-core": major
"@edv4h/usketch-shared": minor
"@edv4h/usketch-plugin-ai-chat": minor
"@edv4h/usketch-plugin-character": minor
"@edv4h/usketch-plugin-debug-hud": minor
"@edv4h/usketch-plugin-keyboard-shortcuts": minor
"@edv4h/usketch-plugin-mode7": minor
"@edv4h/usketch-plugin-presentation": minor
"@edv4h/usketch-plugin-tool-select": minor
"@edv4h/usketch-plugin-window-system": minor
---

**破壊的変更**: プラグインとコアのキーは推奨値になり、既定ではどの操作にもキーが付かなくなった。キーはホストが選ぶ。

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

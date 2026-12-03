---
"@edv4h/usketch-plugin-tabletop": minor
---

「Add game table」「Add player」の操作を HUD の `run` から出し、`addGameTable(deps, center)` / `addTablePlayer(deps, tableId)` として公開しました（`deps` は `{ store, commands? }`）。HUD アクションの挙動は変わりません。

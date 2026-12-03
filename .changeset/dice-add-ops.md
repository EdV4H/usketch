---
"@edv4h/usketch-plugin-dice": minor
---

「Add dice tray」「Add a die」の操作ロジックを HUD の run から純関数 `addDiceTray` / `addDie`（`{ store, specs, commands?, random? }` を受け取る）に出して export。HUD のアクションとサービス（`DiceApi.addTray` / `addDie`）は同じ関数を呼ぶ。挙動は変わらない。

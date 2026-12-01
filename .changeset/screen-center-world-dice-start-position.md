---
"@edv4h/usketch-plugin-dice": patch
"@edv4h/usketch-plugin-start-position": patch
---

画面中央のワールド座標を、手書きの `getScreenSize` + `screenToWorld` ではなく共通の `screenCenterWorld` で求めるようにした（dice のトレイ追加位置、start-position の「今の表示をスタート位置に」）。挙動の変化なし。

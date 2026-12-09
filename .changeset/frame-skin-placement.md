---
"@edv4h/usketch-plugin-shape-frame": minor
---

FrameSkin に `placement` ("inside" | "center" | "outside") を足した。`center` は額縁をフレームの縁の上 (半分外・半分内) に、`outside` は縁の外に描く。既定は今までどおり `inside`。`layoutFrameSkin` の結果に、枠の外へはみ出す幅 `outset` を足した。額縁は描くだけで、フレームの bounds と当たり判定は今までどおり枠の四角のまま。

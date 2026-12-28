---
"@edv4h/usketch-plugin-whiteboard-capture": patch
---

perf: 小さなインクの塊を取り除く処理（`dropSmallComponents`）を、型付き配列 1 本の幅優先の塗りつぶしにして約 1.5 倍速くする（結果は同じ）

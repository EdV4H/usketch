---
"@edv4h/usketch-plugin-start-position": patch
---

perf: HUD のスタート位置設定は、スタート位置の Shape が変わったときだけ読み直す（ほかの図形のドラッグのたびに全図形を走査して再描画しない）

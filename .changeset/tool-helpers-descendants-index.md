---
"@edv4h/usketch-tool-helpers": patch
---

ドラッグ・回転を始めるときの子孫集め（`collectSelectionWithDescendants`）で、コンテナごとに全図形を走査していたのを、親 → 子の表を 1 回だけ作って引くようにした。全選択 2000 図形（フレーム 100〜200 個）のドラッグ開始が 4.5〜7 ms → 約 0.33 ms。集める図形と順番は変わらない。

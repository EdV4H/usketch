---
"@edv4h/usketch-plugin-shape-freedraw": minor
---

線の途中が同じペンの線と交わったら、その位置を両方の線に残す設定 `crossingJoin`（既定 `false`）を足した。

- 手を離したとき、線の中心どうしが交わった位置を、描いた線と相手の線の両方の `crossings`（`{ at, with }[]`）に入れる。`at` は点列の上の位置（整数部が線分の番号、小数部が割合）、`with` は相手の線の id。線は別々のまま、点も動かさない。相手の線への書き込みは線の追加と同じ 1 回の undo
- 実行時は `freedraw:set-crossing-join` `{enabled}` で切り替える。端をつないだところ（`joins`）は交点に数えない
- Ctrl / ⌘ を押しながら離すと、どちらかの設定が有効ならその線は何もつながず、どちらも無効なら端だけつなぐ
- HUD の「フリーハンド › 線をつなぐ」に、`endpointSnap` と `crossingJoin` のスイッチを足した
- `polylineCrossings` / `findStrokeCrossings` / `mergeCrossings` / `pointAt` / `strokeJoinModes` と `StrokeCrossing` 型を export

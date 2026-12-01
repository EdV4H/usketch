---
"@edv4h/usketch-plugin-shape-freedraw": minor
---

線の途中が同じペンの線と交わったときの扱いを選べる設定 `crossingJoin`（`"off"` 既定 / `"record"` / `"trim"` / `"group"`）を足した。

- `"record"`: 線の中心どうしが交わった位置を、描いた線と相手の線の両方の `crossings`（`{ at, with }[]`）に入れる。`at` は点列の上の位置（整数部が線分の番号、小数部が割合）、`with` は相手の線の id。線は別々のまま、点も動かさない
- `"trim"`: 端が相手の線を少しだけ越えていたら（画面上 24px + 太さの半分まで）、はみ出しを切って交点で止め、その端を `joins` に入れる
- `"group"`: 交わった線（端が乗っている線も）と 1 つのグループにまとめる。相手がグループに入っていればそこへ、別々のグループなら 1 つにまとめる（グループのプラグインが要る）
- 相手の線への書き込み・グループ化は線の追加と同じ 1 回の undo。実行時は `freedraw:set-crossing-join` `{mode}` で切り替える
- Ctrl / ⌘ を押しながら離すと、どちらかの設定が有効ならその線は何もつながず、どちらも無効なら端だけつなぐ
- HUD の「フリーハンド › 線をつなぐ」に、`endpointSnap` のスイッチと `crossingJoin` の選択を足した
- `snapEndpoints` に、もうつないだ端を飛ばす `skip` 引数と、つないだ相手の id（`joinedTo`）を足した
- `polylineCrossings` / `findStrokeCrossings` / `mergeCrossings` / `pointAt` / `lengthAlong` / `trimOvershoots` / `strokeJoinModes` / `createJoinGroupCommand` と `StrokeCrossing` / `CrossingJoinMode` 型を export

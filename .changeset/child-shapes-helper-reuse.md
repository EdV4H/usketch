---
"@edv4h/usketch-store": patch
"@edv4h/usketch-plugin-shape-freedraw": patch
---

refactor: グループ解除・「子を残して削除」・フリーハンドの「線をつなぐ（グループ）」で、直接の子を探す処理を自前のループではなく store の `getChildShapes` で行うようにした。見つかる子とその順番は変わらない。

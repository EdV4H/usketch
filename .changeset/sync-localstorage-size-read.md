---
"@edv4h/usketch-plugin-sync-localstorage-yjs": patch
---

perf: ドラッグ中など Shape を更新するたびに Y.Map の件数（`size` は全件を数え直す）を読まない。件数は追加・削除のときだけ読み直し、別クライアントからの追加・削除でも `status.shapeCount` をすぐ更新する。

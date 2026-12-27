---
"@edv4h/usketch-core": patch
---

キーの判定を直した。

- Mac の Chrome / Edge で `Mod` が ⌘ ではなく Ctrl になっていた（`userAgentData.platform` の "macOS" を Mac と見なしていなかった）。
- 「+」を割り当てても動かなかった。
- 「?」や「@」など Shift を押して打つ記号が、キーボード配列によっては一致しなかった。

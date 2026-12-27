---
"@edv4h/usketch-core": patch
---

キーの判定を直した。

- Mac の Chrome / Edge で `Mod` が ⌘ ではなく Ctrl になっていた（`userAgentData.platform` の "macOS" を Mac と見なしていなかった）。
- 「+」を割り当てても動かなかった。
- 「?」や「@」など Shift を押して打つ記号が、キーボード配列によっては一致しなかった。Shift つきの組み合わせ（`Shift+=` など）に割り当てた操作があれば、そちらが先に動く。
- Shift なしで打った記号が、US 配列で同じ位置にある別の記号の割り当てを動かしていた（AZERTY の「!」で「/」など）。

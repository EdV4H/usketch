---
"@edv4h/usketch-plugin-map": patch
---

拠点モードで領域（`territory.region.render` / `territory.label.render`）を表示している間、パンや関係ない変更のたびに全マス分の領域とラベルを描き直していたのをやめました。領域・拠点・タイルサイズ・render 関数が変わらない間は前回描いたものを使い回し、パンでは位置だけを動かします。見た目は変わりません。

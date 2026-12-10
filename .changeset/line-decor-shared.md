---
"@edv4h/usketch-shape-utils": minor
"@edv4h/usketch-plugin-shape-connector": patch
---

矢じりと線種の描画処理を `@edv4h/usketch-shape-utils` に移した（`arrowSizeFor` / `lineDashProps` / `arrowHeadPoints` / `hasStartArrow` / `hasEndArrow` と型 `ArrowHead` / `LineStyle`）。コネクタはそこから使うようになったが、見た目は変わらない。基本図形の線に矢じりを付けるための準備。

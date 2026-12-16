---
"@edv4h/usketch-plugin-export": patch
---

fix(export): ラベル付きの基本図形（矩形・楕円など）を含む範囲や全体を PNG に書き出すと、Chrome で `canvas is tainted ... Tainted canvases may not be exported` になって失敗していたのを直す。ラベルは SVG の `<foreignObject>` で描かれており、Chrome は foreignObject 入りの SVG を blob: URL から canvas に描くと taint する。SVG を data: URL で読むように変えた（`exportRegion` と `exportCanvas` の PNG）。

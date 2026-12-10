---
"@edv4h/usketch-plugin-pages": minor
---

ページの複製で、シェイプのほかにホストが指定したページ doc の Y.Map も写せるようにする（`createPagesPlugin({ pageMaps })` / `createPagesApi({ pageMaps })` / `copyPageContent(from, to, { pageMaps })`）。`api.duplicate(pageId, { name })` で複製したページの名前も指定できる。

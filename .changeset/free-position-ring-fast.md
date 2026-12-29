---
"@edv4h/usketch-shape-utils": patch
---

perf(shape-utils): `findFreePosition` の ring / direction 探索で、直前に当たった矩形を先に調べ、ring では届かない遠くの矩形を最初に外すようにした。返す位置は変わらない（貼り付けで混み合った場所に置くとき、scatter の「重ならない」配置が速くなる）。

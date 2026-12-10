// ページの操作。ページは複数の store（ページ doc）にまたがるので、BoardStore ではなく
// ルート doc とページ doc を受け取る純関数にする。ページ一覧の読み書き（作成・名前・並び・
// 削除・復元）は @edv4h/usketch-sync の関数をそのまま使う。
import type { ShapeData } from "@edv4h/usketch-shared";
import { cloneShapes } from "@edv4h/usketch-store";
import {
	createPage,
	getPage,
	listPages,
	PAGE_SHAPES_MAP_KEY,
	type PageDocHandle,
	type PageMeta,
} from "@edv4h/usketch-sync";
import * as Y from "yjs";

/** ページ doc を開く（ホストの page-doc manager の `open`）。 */
export type OpenPageDoc = (pageId: string) => PageDocHandle;

/** 新しいページの名前の既定（「ページ N」で、使われていない一番小さい N）。 */
export function nextPageName(root: Y.Doc, prefix = "ページ"): string {
	const used = new Set(listPages(root, { includeDeleted: true }).map((p) => p.name));
	for (let n = listPages(root).length + 1; ; n++) {
		const name = `${prefix} ${n}`;
		if (!used.has(name)) return name;
	}
}

/** 複製したページの名前（「元の名前 のコピー」）。 */
export function copyName(name: string): string {
	return `${name || "ページ"} のコピー`;
}

/** {@link copyPageContent} / {@link duplicatePage} のオプション。 */
export interface CopyPageContentOptions {
	/**
	 * シェイプのほかに写す、ページ doc の Y.Map の名前（ホストがページごとに持つ値。背景・名簿など）。
	 * 中身はそのまま写す（Y の型は作り直し、ほかの値は複製する）。写し先の同じキーは上書きする。
	 */
	pageMaps?: readonly string[];
}

// Y の型は 1 つの doc にしか入れられないので clone() で作り直す。ほかの値も 2 つの doc が同じ
// オブジェクトを持たないよう複製する。
const cloneForOtherDoc = (value: unknown): unknown =>
	value instanceof Y.AbstractType ? value.clone() : structuredClone(value);

/**
 * ページ doc の中身を別のページ doc へ複製する。シェイプは新しい id にし、複製したもの
 * どうしの参照（親子・コネクタ）は張り替える。`pageMaps` の Map も写す。複製したシェイプの数を返す。
 */
export function copyPageContent(
	from: Y.Doc,
	to: Y.Doc,
	options: CopyPageContentOptions = {},
): number {
	const shapes = [...from.getMap<ShapeData>(PAGE_SHAPES_MAP_KEY).values()];
	const { shapes: cloned } = cloneShapes(shapes);
	const target = to.getMap<ShapeData>(PAGE_SHAPES_MAP_KEY);
	to.transact(() => {
		for (const shape of cloned) target.set(shape.id, JSON.parse(JSON.stringify(shape)));
		for (const name of options.pageMaps ?? []) {
			if (name === PAGE_SHAPES_MAP_KEY) continue;
			const source = from.getMap<unknown>(name);
			const dest = to.getMap<unknown>(name);
			for (const [key, value] of source) dest.set(key, cloneForOtherDoc(value));
		}
	});
	return cloned.length;
}

/**
 * ページを複製する。元のページの直後に新しいページを足し、中身（シェイプと `pageMaps` の Map）を写す。
 * 元のページは読み込みを待ってから写す。足したページを返す。
 */
export async function duplicatePage(
	root: Y.Doc,
	sourceId: string,
	openPageDoc: OpenPageDoc,
	options: { name?: string } & CopyPageContentOptions = {},
): Promise<PageMeta> {
	const source = getPage(root, sourceId);
	if (!source || source.deletedAt !== undefined) throw new Error(`Page not found: ${sourceId}`);
	const from = openPageDoc(sourceId);
	try {
		await from.whenLoaded;
		// プリセットとプラグインも引き継ぐ（同じプラグインで開くように）
		const page = createPage(root, {
			name: options.name ?? copyName(source.name),
			after: sourceId,
			preset: source.preset,
			plugins: source.plugins,
		});
		const to = openPageDoc(page.id);
		try {
			copyPageContent(from.doc, to.doc, { pageMaps: options.pageMaps });
		} finally {
			to.release();
		}
		return page;
	} finally {
		from.release();
	}
}

/** 並び順で `pageId` の次（`step` = 1）・前（-1）のページ。端なら null。 */
export function neighborPage(root: Y.Doc, pageId: string, step: 1 | -1): PageMeta | null {
	const pages = listPages(root);
	const index = pages.findIndex((p) => p.id === pageId);
	if (index < 0) return null;
	return pages[index + step] ?? null;
}

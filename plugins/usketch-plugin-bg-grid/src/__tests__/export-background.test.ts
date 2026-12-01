import type { Layer, PluginContext } from "@edv4h/usketch-shared";
import type { ReactElement } from "react";
import { describe, expect, it } from "vitest";
import { GRID_SIZE, renderGridExportBackground } from "../export-background.js";
import { createGridBgPlugin, gridBgService } from "../plugin.js";

type Props = Record<string, unknown> & { children?: unknown };

/** Depth-first list of [type, props] for every element in the tree. */
function flatten(node: unknown): [string, Props][] {
	if (!node || typeof node !== "object") return [];
	if (Array.isArray(node)) return node.flatMap(flatten);
	const el = node as ReactElement<Props>;
	return [[String(el.type), el.props], ...flatten(el.props.children)];
}

const rect = { x: -15, y: 30, width: 120, height: 80 };

describe("renderGridExportBackground", () => {
	it("ボード座標の pattern で矩形を塗る（間隔はズーム非依存）", () => {
		const els = flatten(renderGridExportBackground({ rect, zoom: 1, idPrefix: "p" }));
		const pattern = els.find(([t]) => t === "pattern")?.[1];
		expect(pattern).toMatchObject({
			id: "p-pattern",
			x: 0,
			y: 0,
			width: GRID_SIZE,
			height: GRID_SIZE,
			patternUnits: "userSpaceOnUse",
		});
		const fill = els.find(([t, p]) => t === "rect" && p.fill === "url(#p-pattern)")?.[1];
		expect(fill).toMatchObject(rect);
	});

	it("線幅は画面 1px = 1/zoom ボード単位", () => {
		const strokeAt = (zoom: number) =>
			flatten(renderGridExportBackground({ rect, zoom, idPrefix: "p" })).find(
				([t]) => t === "path",
			)?.[1].strokeWidth;
		expect(strokeAt(1)).toBe(1);
		expect(strokeAt(2)).toBe(0.5);
		expect(strokeAt(0.5)).toBe(2);
	});
});

describe("createGridBgPlugin の renderExportBackground", () => {
	it("bg:set に追従して表示中だけ描く", () => {
		let layer: Layer | undefined;
		const handlers = new Map<string, (p: unknown) => void>();
		const ctx = {
			layers: { register: (l: Layer) => (layer = l), unregister: () => {} },
			events: {
				on: (name: string, fn: (p: unknown) => void) => {
					handlers.set(name, fn);
					return () => {};
				},
				emit: () => {},
			},
			actions: { register: () => () => {} },
			services: (() => {
				const m = new Map<string, unknown>();
				return {
					provide: (k: string, v: unknown) => {
						m.set(k, v);
						return () => m.delete(k);
					},
					get: (k: string) => m.get(k),
					has: (k: string) => m.has(k),
				};
			})(),
		} as unknown as PluginContext;
		createGridBgPlugin().setup(ctx);

		const exportCtx = { rect, zoom: 1, idPrefix: "p" };
		expect(layer?.renderExportBackground?.(exportCtx)).not.toBeNull();
		handlers.get("bg:set")?.({ type: "dots" });
		expect(layer?.renderExportBackground?.(exportCtx)).toBeNull();
	});
});

describe("createGridBgPlugin の線の色", () => {
	const setupPlugin = (options?: Parameters<typeof createGridBgPlugin>[0]) => {
		let layer: Layer | undefined;
		const handlers = new Map<string, (p: unknown) => void>();
		const services = new Map<string, unknown>();
		const ctx = {
			layers: { register: (l: Layer) => (layer = l), unregister: () => {} },
			events: {
				on: (name: string, fn: (p: unknown) => void) => {
					handlers.set(name, fn);
					return () => {};
				},
				emit: () => {},
			},
			actions: { register: () => () => {} },
			services: {
				provide: (k: string, v: unknown) => {
					services.set(k, v);
					return () => services.delete(k);
				},
				get: (k: string) => services.get(k),
				has: (k: string) => services.has(k),
			},
		} as unknown as PluginContext;
		createGridBgPlugin(options).setup(ctx);
		const stroke = () => {
			const el = layer?.renderExportBackground?.({ rect, zoom: 1, idPrefix: "p" });
			const path = flatten(el).find(([t]) => t === "path")?.[1];
			return { stroke: path?.stroke, opacity: path?.opacity };
		};
		const api = gridBgService.get(ctx.services);
		return { handlers, stroke, api };
	};

	it("既定は組み込みの色、options.style で既定を変えられる", () => {
		expect(setupPlugin().stroke()).toEqual({ stroke: "#e0e0e0", opacity: 0.5 });
		expect(setupPlugin({ style: { color: "#123456" } }).stroke()).toEqual({
			stroke: "#123456",
			opacity: 0.5,
		});
	});

	it("bg:set-style は省いた項目を保ち、null で既定に戻す", () => {
		const { handlers, stroke } = setupPlugin({ style: { opacity: 0.4 } });
		handlers.get("bg:set-style")?.({ color: "#ffffff", opacity: 0.8 });
		expect(stroke()).toEqual({ stroke: "#ffffff", opacity: 0.8 });
		handlers.get("bg:set-style")?.({ opacity: 0.3 });
		expect(stroke()).toEqual({ stroke: "#ffffff", opacity: 0.3 });
		handlers.get("bg:set-style")?.({ color: null, opacity: null });
		expect(stroke()).toEqual({ stroke: "#e0e0e0", opacity: 0.4 });
	});

	it("target が dots のときは変わらない", () => {
		const { handlers, stroke } = setupPlugin();
		handlers.get("bg:set-style")?.({ target: "dots", color: "#ffffff" });
		expect(stroke().stroke).toBe("#e0e0e0");
		handlers.get("bg:set-style")?.({ target: "grid", color: "#ffffff" });
		expect(stroke().stroke).toBe("#ffffff");
	});

	it("サービスでも読み書きでき、インスタンスごとに別の状態を持つ", () => {
		const a = setupPlugin({ style: { color: "#111111" } });
		const b = setupPlugin({ style: { color: "#222222" } });
		a.api?.setStyle({ opacity: 0.9 });
		expect(a.api?.getStyle()).toEqual({ color: "#111111", opacity: 0.9 });
		expect(b.api?.getStyle()).toEqual({ color: "#222222", opacity: 0.5 });
		expect(a.stroke()).toEqual({ stroke: "#111111", opacity: 0.9 });
	});
});

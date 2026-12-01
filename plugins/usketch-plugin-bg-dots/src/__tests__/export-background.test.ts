import type { Layer, PluginContext } from "@edv4h/usketch-shared";
import type { ReactElement } from "react";
import { describe, expect, it } from "vitest";
import { DOT_RADIUS, DOT_SPACING, renderDotsExportBackground } from "../export-background.js";
import { createDotsBgPlugin, dotsBgService } from "../plugin.js";

type Props = Record<string, unknown> & { children?: unknown };

/** Depth-first list of [type, props] for every element in the tree. */
function flatten(node: unknown): [string, Props][] {
	if (!node || typeof node !== "object") return [];
	if (Array.isArray(node)) return node.flatMap(flatten);
	const el = node as ReactElement<Props>;
	return [[String(el.type), el.props], ...flatten(el.props.children)];
}

const rect = { x: -15, y: 30, width: 120, height: 80 };

describe("renderDotsExportBackground", () => {
	it("ドットはボード座標固定（ズームで変わらない）で矩形を塗る", () => {
		const at1 = renderDotsExportBackground({ rect, zoom: 1, idPrefix: "p" });
		const at3 = renderDotsExportBackground({ rect, zoom: 3, idPrefix: "p" });
		expect(flatten(at3)).toEqual(flatten(at1));

		const els = flatten(at1);
		expect(els.find(([t]) => t === "pattern")?.[1]).toMatchObject({
			id: "p-pattern",
			x: 0,
			y: 0,
			width: DOT_SPACING,
			height: DOT_SPACING,
			patternUnits: "userSpaceOnUse",
		});
		expect(els.find(([t]) => t === "circle")?.[1]).toMatchObject({
			cx: DOT_SPACING / 2,
			cy: DOT_SPACING / 2,
			r: DOT_RADIUS,
		});
		const fill = els.find(([t, p]) => t === "rect" && p.fill === "url(#p-pattern)")?.[1];
		expect(fill).toMatchObject(rect);
	});
});

describe("createDotsBgPlugin の renderExportBackground", () => {
	it("bg:set に追従して表示中だけ描く（既定は非表示）", () => {
		let layer: Layer | undefined;
		const handlers = new Map<string, (p: unknown) => void>();
		const ctx = {
			layers: { register: (l: Layer) => (layer = l), unregister: () => {} },
			events: {
				on: (name: string, fn: (p: unknown) => void) => {
					handlers.set(name, fn);
					return () => {};
				},
			},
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
		createDotsBgPlugin().setup(ctx);

		const exportCtx = { rect, zoom: 1, idPrefix: "p" };
		expect(layer?.renderExportBackground?.(exportCtx)).toBeNull();
		handlers.get("bg:set")?.({ type: "dots" });
		expect(layer?.renderExportBackground?.(exportCtx)).not.toBeNull();
	});
});

describe("createDotsBgPlugin のドットの色", () => {
	const setupPlugin = (options?: Parameters<typeof createDotsBgPlugin>[0]) => {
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
			},
			services: {
				provide: (k: string, v: unknown) => {
					services.set(k, v);
					return () => services.delete(k);
				},
				get: (k: string) => services.get(k),
				has: (k: string) => services.has(k),
			},
		} as unknown as PluginContext;
		createDotsBgPlugin(options).setup(ctx);
		handlers.get("bg:set")?.({ type: "dots" });
		const fill = () => {
			const el = layer?.renderExportBackground?.({ rect, zoom: 1, idPrefix: "p" });
			const circle = flatten(el).find(([t]) => t === "circle")?.[1];
			return { fill: circle?.fill, opacity: circle?.opacity };
		};
		return { handlers, fill, api: dotsBgService.get(ctx.services) };
	};

	it("options.style が既定になり、bg:set-style で変わり、null で既定に戻る", () => {
		const { handlers, fill } = setupPlugin({ style: { color: "#abcdef" } });
		expect(fill()).toEqual({ fill: "#abcdef", opacity: 0.6 });
		handlers.get("bg:set-style")?.({ color: "#ffffff", opacity: 0.3 });
		expect(fill()).toEqual({ fill: "#ffffff", opacity: 0.3 });
		handlers.get("bg:set-style")?.({ target: "grid", color: "#000000" });
		expect(fill()).toEqual({ fill: "#ffffff", opacity: 0.3 });
		handlers.get("bg:set-style")?.({ color: null, opacity: null });
		expect(fill()).toEqual({ fill: "#abcdef", opacity: 0.6 });
	});

	it("サービスで読み書きできる", () => {
		const { api, fill } = setupPlugin();
		api?.setStyle({ color: "rgb(255, 255, 255)" });
		expect(api?.getStyle()).toEqual({ color: "rgb(255, 255, 255)", opacity: 0.6 });
		expect(fill().fill).toBe("rgb(255, 255, 255)");
	});
});

import type { Layer, PluginContext } from "@edv4h/usketch-shared";
import type { ReactElement } from "react";
import { describe, expect, it } from "vitest";
import { colorBackdropKind } from "../kinds/color.js";
import { createImageBackdropKind, cssUrl, isImageBackdropSrc } from "../kinds/image.js";
import { BG_LAYER_IDS, bgLayerService, createBgLayerPlugin } from "../plugin.js";
import { parseBackdropSpec, resolveBackdrop } from "../spec.js";
import type { BackdropKind, BackdropSpec } from "../types.js";

type Props = Record<string, unknown> & { children?: unknown };

/** Depth-first list of [type, props] for every element in the tree. */
function flatten(node: unknown): [string, Props][] {
	if (!node || typeof node !== "object") return [];
	if (Array.isArray(node)) return node.flatMap(flatten);
	const el = node as ReactElement<Props>;
	return [[String(el.type), el.props], ...flatten(el.props.children)];
}

const rect = { x: -10, y: 20, width: 300, height: 200 };
const exportCtx = { rect, zoom: 2, idPrefix: "p" };

function createSource(initial: unknown) {
	let value = initial;
	const listeners = new Set<() => void>();
	return {
		source: {
			get: () => value as BackdropSpec | null,
			subscribe: (cb: () => void) => {
				listeners.add(cb);
				return () => listeners.delete(cb);
			},
		},
		set(next: unknown) {
			value = next;
			for (const fn of listeners) fn();
		},
		listenerCount: () => listeners.size,
	};
}

function setup(options: Parameters<typeof createBgLayerPlugin>[0]) {
	const layers = new Map<string, Layer>();
	const services = new Map<string, unknown>();
	const ctx = {
		layers: {
			register: (l: Layer) => layers.set(l.id, l),
			unregister: (id: string) => layers.delete(id),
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
	const teardown = createBgLayerPlugin(options).setup(ctx);
	const exported = () =>
		layers.get(BG_LAYER_IDS.world)?.renderExportBackground?.(exportCtx) ?? null;
	return { layers, api: bgLayerService.get(ctx.services), exported, teardown };
}

describe("parseBackdropSpec", () => {
	it("needs a kind; drops bad optional fields; clamps dim", () => {
		expect(parseBackdropSpec(null)).toBeNull();
		expect(parseBackdropSpec({ kind: "" })).toBeNull();
		expect(parseBackdropSpec({ kind: "x", anchor: "sky", dim: 3, dimColor: "nope" })).toEqual({
			kind: "x",
			dim: 1,
		});
		expect(
			parseBackdropSpec({ kind: "x", params: { a: 1 }, anchor: "world", dimColor: "#000" }),
		).toEqual({ kind: "x", params: { a: 1 }, anchor: "world", dimColor: "#000" });
	});
});

describe("resolveBackdrop", () => {
	const screenOnly: BackdropKind<{ n: number }> = {
		anchors: ["screen"],
		defaultAnchor: "screen",
		parseParams: (raw) =>
			typeof (raw as { n?: unknown })?.n === "number" ? (raw as { n: number }) : null,
		render: () => null,
	};
	const kinds = new Map<string, BackdropKind<unknown>>([
		["fx", screenOnly as BackdropKind<unknown>],
	]);

	it("falls back to the kind's default anchor when the spec's isn't supported", () => {
		expect(resolveBackdrop({ kind: "fx", params: { n: 1 }, anchor: "world" }, kinds)?.anchor).toBe(
			"screen",
		);
	});

	it("is null for an unknown kind or unparsable params", () => {
		expect(resolveBackdrop({ kind: "nope" }, kinds)).toBeNull();
		expect(resolveBackdrop({ kind: "fx", params: { n: "1" } }, kinds)).toBeNull();
	});
});

describe("isImageBackdropSrc", () => {
	it("allows http(s), blob and data:image only", () => {
		expect(isImageBackdropSrc("https://example.com/a.png")).toBe(true);
		expect(isImageBackdropSrc("blob:https://example.com/x")).toBe(true);
		expect(isImageBackdropSrc("data:image/png;base64,AAAA")).toBe(true);
		expect(isImageBackdropSrc("javascript:alert(1)")).toBe(false);
		expect(isImageBackdropSrc("data:text/html,<p>")).toBe(false);
		expect(isImageBackdropSrc("/relative.png")).toBe(false);
	});
});

describe("createBgLayerPlugin", () => {
	it("registers a world (tilted) and a screen layer under the grid", () => {
		const { layers } = setup({ source: createSource(null).source });
		expect(layers.get(BG_LAYER_IDS.world)).toMatchObject({ view3d: "tilt", order: 5, fixed: true });
		expect(layers.get(BG_LAYER_IDS.screen)).toMatchObject({ view3d: "screen", order: 5 });
	});

	it("exports a color backdrop with its dim veil, and follows the source", () => {
		const src = createSource({ kind: "color", params: { color: "#102030" }, dim: 0.25 });
		const { exported } = setup({ source: src.source });
		const els = flatten(exported());
		expect(els.filter(([t]) => t === "rect").map(([, p]) => [p.fill, p.opacity])).toEqual([
			["#102030", undefined],
			["#ffffff", 0.25],
		]);
		src.set(null);
		expect(exported()).toBeNull();
		src.set({ kind: "color", params: { color: "not-a-color" } });
		expect(exported()).toBeNull();
	});

	const DATA = "data:image/png;base64,AAAA";

	it("tiles a world image in board units, and a screen tile in screen px centered on the region", () => {
		const src = createSource({
			kind: "image",
			anchor: "world",
			params: { src: DATA, fit: "tile", tileSize: 100 },
		});
		const { exported } = setup({ source: src.source });
		expect(flatten(exported()).find(([t]) => t === "pattern")?.[1]).toMatchObject({
			x: 0,
			y: 0,
			width: 100,
			height: 100,
		});
		src.set({ kind: "image", anchor: "screen", params: { src: DATA, fit: "tile", tileSize: 100 } });
		// zoom 2 → a 100 screen-px tile is 50 board units, centered on the region.
		expect(flatten(exported()).find(([t]) => t === "pattern")?.[1]).toMatchObject({
			x: rect.x + rect.width / 2 - 25,
			y: rect.y + rect.height / 2 - 25,
			width: 50,
		});
		src.set({ kind: "image", params: { src: DATA, fit: "cover" } });
		expect(flatten(exported()).find(([t]) => t === "image")?.[1]).toMatchObject({
			...rect,
			href: DATA,
			preserveAspectRatio: "xMidYMid slice",
		});
	});

	it("exports an http(s) image only through resolveExportSrc", () => {
		const spec = { kind: "image", params: { src: "https://example.com/w.png", fit: "contain" } };
		expect(setup({ source: createSource(spec).source }).exported()).toBeNull();
		const { exported } = setup({
			source: createSource(spec).source,
			image: { resolveExportSrc: (p) => (p.url.endsWith("w.png") ? DATA : undefined) },
		});
		expect(flatten(exported()).find(([t]) => t === "image")?.[1].href).toBe(DATA);
	});

	it("passes image src through resolveSrc; nothing (no veil either) until it resolves", () => {
		let ready = false;
		const src = createSource({ kind: "image", params: { src: "asset:1" }, dim: 0.5 });
		const { api, exported } = setup({
			source: src.source,
			image: { resolveSrc: (s) => (s === "asset:1" && ready ? DATA : undefined) },
		});
		expect(exported()).toBeNull();
		ready = true;
		// The plugin can't see resolveSrc change; the host asks it to read again.
		expect(exported()).toBeNull();
		api?.refresh();
		const els = flatten(exported());
		expect(els.find(([t]) => t === "image")?.[1].href).toBe(DATA);
		expect(els.find(([t]) => t === "rect")?.[1]).toMatchObject({ fill: "#ffffff", opacity: 0.5 });
		src.set({ kind: "image", params: { src: "javascript:alert(1)" } });
		expect(exported()).toBeNull();
	});

	it("cssUrl escapes quotes, backslashes and line breaks", () => {
		expect(cssUrl('https://e.com/a"b\\c\nd.png')).toBe(
			'url("https://e.com/a\\22 b\\5c c\\a d.png")',
		);
	});

	it("lets the host add kinds (options or service) and pause motion", () => {
		const fx: BackdropKind<unknown> = {
			anchors: ["screen"],
			defaultAnchor: "screen",
			render: () => null,
			renderExport: ({ rect: r }) => <rect data-fx="1" x={r.x} y={r.y} />,
		};
		const src = createSource({ kind: "fx" });
		const { api, exported } = setup({ source: src.source, builtinKinds: false });
		expect(api?.kindIds()).toEqual([]);
		expect(exported()).toBeNull();
		const remove = api?.registerKind("fx", fx);
		expect(api?.kindIds()).toEqual(["fx"]);
		expect(flatten(exported()).some(([, p]) => p["data-fx"] === "1")).toBe(true);
		remove?.();
		expect(exported()).toBeNull();

		expect(api?.isPaused()).toBe(false);
		api?.setPaused(true);
		expect(api?.isPaused()).toBe(true);
	});

	it("getSpec returns the validated spec; teardown unsubscribes and unregisters", () => {
		const src = createSource({ kind: "color", params: { color: "#fff" }, dim: 9 });
		const { api, layers, teardown } = setup({ source: src.source });
		expect(api?.getSpec()).toEqual({ kind: "color", params: { color: "#fff" }, dim: 1 });
		expect(src.listenerCount()).toBe(1);
		if (typeof teardown === "function") teardown();
		expect(src.listenerCount()).toBe(0);
		expect(layers.size).toBe(0);
	});

	it("the color kind fills both anchors", () => {
		expect(colorBackdropKind.anchors).toEqual(["screen", "world"]);
		expect(createImageBackdropKind().defaultAnchor).toBe("screen");
	});
});

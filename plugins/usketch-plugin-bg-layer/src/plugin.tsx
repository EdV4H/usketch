import type {
	LayerExportBackgroundContext,
	LayerRenderContext,
	PluginContext,
	UsketchPlugin,
} from "@edv4h/usketch-shared";
import { defineService } from "@edv4h/usketch-shared";
import { useSyncExternalStore } from "react";
import { colorBackdropKind } from "./kinds/color.js";
import { createImageBackdropKind, type ImageBackdropKindOptions } from "./kinds/image.js";
import { usePageHidden, useReducedMotion } from "./motion.js";
import { parseBackdropSpec, type ResolvedBackdrop, resolveBackdrop } from "./spec.js";
import type {
	BackdropAnchor,
	BackdropKind,
	BackdropRenderContext,
	BackdropSource,
	BackdropSpec,
} from "./types.js";

export const BG_LAYER_PLUGIN_ID = "usketch-plugin-bg-layer";

/** Layer ids: one per anchor, because a 3D view tilts the world one and not the screen one. */
export const BG_LAYER_IDS = {
	world: "bg-layer-world",
	screen: "bg-layer-screen",
} as const satisfies Record<BackdropAnchor, string>;

/** Under bg-grid / bg-dots (order 10), above Mode 7's sky (order 1). */
export const DEFAULT_BG_LAYER_ORDER = 5;

// biome-ignore lint/suspicious/noExplicitAny: kinds have their own params types
type AnyBackdropKind = BackdropKind<any>;

/** The backdrop plugin's host-facing API (on `ctx.services` / `app.services`). */
export interface BgLayerApi {
	/** The current backdrop as the source gives it (validated), or `null`. */
	getSpec(): BackdropSpec | null;
	/** Registered kind ids. */
	kindIds(): string[];
	/** Add (or replace) a kind. Returns a function that removes it again. */
	registerKind(id: string, kind: AnyBackdropKind): () => void;
	/**
	 * Read the source again. Call it when something the kinds read besides the spec
	 * changed, e.g. the built-in image kind's `resolveSrc` can now resolve an asset.
	 */
	refresh(): void;
	/**
	 * Ask animated kinds to stand still (e.g. a "stop background motion" setting).
	 * They also stop while the page is hidden and should honor reduced motion.
	 */
	setPaused(paused: boolean): void;
	isPaused(): boolean;
}

export const bgLayerService = defineService<BgLayerApi>(BG_LAYER_PLUGIN_ID);

export interface BgLayerPluginOptions {
	/** Where the backdrop is stored (the host decides: per board, per page, per user…). */
	source: BackdropSource;
	/** Extra kinds by id (a host's patterns and effects). Same id as a built-in replaces it. */
	kinds?: Record<string, AnyBackdropKind>;
	/** Register the built-in `color` and `image` kinds (default true). */
	builtinKinds?: boolean;
	/** Options for the built-in `image` kind (e.g. `resolveSrc`). */
	image?: ImageBackdropKindOptions;
	/** Layer order (default {@link DEFAULT_BG_LAYER_ORDER}). */
	order?: number;
}

// ── Per-instance state ──

interface BgLayerState {
	subscribe(cb: () => void): () => void;
	/** Changes whenever the source, the kinds or `paused` change. */
	version(): number;
	/** Read the source again (e.g. an image's `resolveSrc` answer changed). */
	invalidate(): void;
	resolved(): ResolvedBackdrop | null;
	spec(): BackdropSpec | null;
	kinds: Map<string, AnyBackdropKind>;
	registerKind(id: string, kind: AnyBackdropKind): () => void;
	paused(): boolean;
	setPaused(v: boolean): void;
	dispose(): void;
}

function createBgLayerState(source: BackdropSource, initialKinds: Map<string, AnyBackdropKind>) {
	const kinds = new Map(initialKinds);
	const listeners = new Set<() => void>();
	// `version` tells React to re-render; `specVersion` tells the cache to re-read the
	// source. `paused` only bumps `version`, so kinds keep the same `params` object.
	let version = 0;
	let specVersion = 0;
	let paused = false;
	let cachedVersion = -1;
	let cachedSpec: BackdropSpec | null = null;
	let cachedResolved: ResolvedBackdrop | null = null;
	const notify = () => {
		version++;
		for (const fn of listeners) fn();
	};
	const bump = () => {
		specVersion++;
		notify();
	};
	const refresh = () => {
		if (cachedVersion === specVersion) return;
		cachedVersion = specVersion;
		cachedSpec = parseBackdropSpec(source.get());
		cachedResolved = resolveBackdrop(cachedSpec, kinds);
	};
	const offSource = source.subscribe(bump);
	const state: BgLayerState = {
		subscribe(cb) {
			listeners.add(cb);
			return () => listeners.delete(cb);
		},
		version: () => version,
		invalidate: bump,
		resolved() {
			refresh();
			return cachedResolved;
		},
		spec() {
			refresh();
			return cachedSpec;
		},
		kinds,
		registerKind(id, kind) {
			kinds.set(id, kind);
			bump();
			return () => {
				if (kinds.get(id) !== kind) return;
				kinds.delete(id);
				bump();
			};
		},
		paused: () => paused,
		setPaused(v) {
			if (v === paused) return;
			paused = v;
			notify();
		},
		dispose() {
			offSource();
			listeners.clear();
		},
	};
	return state;
}

// ── React component ──

// A serial per kind object, so a kind replaced under the same id mounts a fresh
// component (its `render` may use a different set of hooks).
const kindSerials = new WeakMap<object, number>();
let nextKindSerial = 0;
function kindKey(id: string, kind: AnyBackdropKind): string {
	let serial = kindSerials.get(kind);
	if (serial === undefined) {
		serial = nextKindSerial++;
		kindSerials.set(kind, serial);
	}
	return `${id}#${serial}`;
}

/** Renders a kind as its own component (its `render` may use hooks). */
function KindView({ kind, ctx }: { kind: AnyBackdropKind; ctx: BackdropRenderContext<unknown> }) {
	return kind.render(ctx);
}

function BackdropView({
	state,
	anchor,
	viewport,
	view3dOverscan = 0,
}: {
	state: BgLayerState;
	anchor: BackdropAnchor;
	viewport: LayerRenderContext["viewport"];
	view3dOverscan?: number;
}) {
	useSyncExternalStore(state.subscribe, state.version, state.version);
	const reducedMotion = useReducedMotion();
	const hidden = usePageHidden();
	const backdrop = state.resolved();
	if (!backdrop || backdrop.anchor !== anchor) return null;
	const overscan = Math.max(0, Math.ceil(view3dOverscan));
	return (
		<div data-bg-layer={anchor} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
			<KindView
				// A new kind starts a fresh component, so kinds may use hooks in `render`.
				key={kindKey(backdrop.kindId, backdrop.kind)}
				kind={backdrop.kind}
				ctx={{
					params: backdrop.params,
					anchor,
					viewport,
					overscan,
					paused: state.paused() || hidden,
					reducedMotion,
				}}
			/>
			{backdrop.dim > 0 && (
				<div
					style={{
						position: "absolute",
						inset: -overscan,
						background: backdrop.dimColor,
						opacity: backdrop.dim,
					}}
				/>
			)}
		</div>
	);
}

function renderBackdropExport(state: BgLayerState, ctx: LayerExportBackgroundContext) {
	const backdrop = state.resolved();
	if (!backdrop?.kind.renderExport) return null;
	const content = backdrop.kind.renderExport({
		params: backdrop.params,
		anchor: backdrop.anchor,
		rect: ctx.rect,
		zoom: ctx.zoom,
		idPrefix: ctx.idPrefix,
	});
	if (!content) return null;
	const { rect } = ctx;
	return (
		<g>
			{content}
			{backdrop.dim > 0 && (
				<rect
					x={rect.x}
					y={rect.y}
					width={rect.width}
					height={rect.height}
					fill={backdrop.dimColor}
					opacity={backdrop.dim}
				/>
			)}
		</g>
	);
}

// ── Plugin ──

/**
 * A backdrop under the grid: a solid color, an image, or anything the host registers
 * as a {@link BackdropKind} (patterns, animated effects…). The host owns where the
 * backdrop is stored and hands it over as a {@link BackdropSource}.
 */
export function createBgLayerPlugin(options: BgLayerPluginOptions): UsketchPlugin {
	return {
		id: BG_LAYER_PLUGIN_ID,
		name: "Background Layer",

		setup(ctx: PluginContext) {
			const initial = new Map<string, AnyBackdropKind>();
			if (options.builtinKinds !== false) {
				initial.set("color", colorBackdropKind);
				initial.set("image", createImageBackdropKind(options.image));
			}
			for (const [id, kind] of Object.entries(options.kinds ?? {})) initial.set(id, kind);
			const state = createBgLayerState(options.source, initial);
			const order = options.order ?? DEFAULT_BG_LAYER_ORDER;

			ctx.layers.register({
				id: BG_LAYER_IDS.world,
				view3d: "tilt",
				order,
				fixed: true,
				render: (renderCtx) => (
					<BackdropView
						state={state}
						anchor="world"
						viewport={renderCtx.viewport}
						view3dOverscan={renderCtx.view3dOverscan}
					/>
				),
				// One layer exports the backdrop, whichever anchor it has.
				renderExportBackground: (exportCtx) => renderBackdropExport(state, exportCtx),
			});
			ctx.layers.register({
				id: BG_LAYER_IDS.screen,
				view3d: "screen",
				order,
				fixed: true,
				render: (renderCtx) => (
					<BackdropView state={state} anchor="screen" viewport={renderCtx.viewport} />
				),
			});

			const unprovide = bgLayerService.provide(ctx.services, {
				getSpec: () => state.spec(),
				kindIds: () => [...state.kinds.keys()],
				registerKind: (id, kind) => state.registerKind(id, kind),
				refresh: () => state.invalidate(),
				setPaused: (paused) => state.setPaused(paused),
				isPaused: () => state.paused(),
			});

			return () => {
				unprovide();
				ctx.layers.unregister(BG_LAYER_IDS.world);
				ctx.layers.unregister(BG_LAYER_IDS.screen);
				state.dispose();
			};
		},
	};
}

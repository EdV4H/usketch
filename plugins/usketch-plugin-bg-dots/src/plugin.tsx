import type {
	BgStyle,
	BgStylePatch,
	LayerRenderContext,
	PluginContext,
	ResolvedBgStyle,
	UsketchPlugin,
} from "@edv4h/usketch-shared";
import {
	bgStylePatchTargets,
	defineService,
	mergeBgStyle,
	resolveBgStyle,
} from "@edv4h/usketch-shared";
import { useId, useSyncExternalStore } from "react";
import {
	DOT_COLOR,
	DOT_OPACITY,
	DOT_RADIUS,
	DOT_SPACING,
	renderDotsExportBackground,
} from "./export-background.js";
import { PatternBox } from "./pattern-box.js";

/** The pattern name `bg:set-style`'s `target` uses for the dots. */
export const DOTS_STYLE_TARGET = "dots";

/** The dots plugin's host-facing API (on `ctx.services` / `app.services`). */
export interface DotsBgApi {
	/** The current dot color / opacity. */
	getStyle(): ResolvedBgStyle;
	/** Change the dot color / opacity (see {@link BgStylePatch}; `target` is ignored). */
	setStyle(patch: BgStylePatch): void;
}

export const dotsBgService = defineService<DotsBgApi>("usketch-plugin-bg-dots");

// ── Per-instance state (visibility, dot style) ──

interface DotsState {
	subscribe(cb: () => void): () => void;
	visible(): boolean;
	setVisible(v: boolean): void;
	style(): ResolvedBgStyle;
	setStyle(patch: BgStylePatch | null | undefined): void;
}

function createDotsState(defaultStyle: ResolvedBgStyle): DotsState {
	let visible = false;
	// The dot color / opacity: the plugin's `style` option, changed at runtime by
	// `bg:set-style` / the service.
	let style = defaultStyle;
	const listeners = new Set<() => void>();
	const notify = () => {
		for (const fn of listeners) fn();
	};
	return {
		subscribe(cb) {
			listeners.add(cb);
			return () => listeners.delete(cb);
		},
		visible: () => visible,
		setVisible(v) {
			if (v === visible) return;
			visible = v;
			notify();
		},
		style: () => style,
		setStyle(patch) {
			const next = mergeBgStyle(style, patch, defaultStyle);
			if (next.color === style.color && next.opacity === style.opacity) return;
			style = next;
			notify();
		},
	};
}

// ── React component ──

function DotsBackground({
	state,
	viewport,
	view3dOverscan = 0,
}: {
	state: DotsState;
	viewport: LayerRenderContext["viewport"];
	/** The core's 3D overscan (`LayerRenderContext.view3dOverscan`). */
	view3dOverscan?: number;
}) {
	const show = useSyncExternalStore(state.subscribe, state.visible);
	const dotStyle = useSyncExternalStore(state.subscribe, state.style);
	const patternId = useId();
	if (!show) return null;

	const size = DOT_SPACING * viewport.zoom;
	const r = DOT_RADIUS * viewport.zoom;

	return (
		<PatternBox
			viewport={viewport}
			pad={Math.ceil(view3dOverscan)}
			cellSize={size}
			renderPattern={(offsetX, offsetY) => (
				<svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
					<defs>
						<pattern
							id={patternId}
							x={offsetX}
							y={offsetY}
							width={size}
							height={size}
							patternUnits="userSpaceOnUse"
						>
							<circle
								cx={size / 2}
								cy={size / 2}
								r={r}
								fill={dotStyle.color}
								opacity={dotStyle.opacity}
							/>
						</pattern>
					</defs>
					<rect width="100%" height="100%" fill={`url(#${patternId})`} />
				</svg>
			)}
		/>
	);
}

// ── Plugin ──

export interface DotsBgPluginOptions {
	/**
	 * The default dot color / opacity (built-in: a light gray). `bg:set-style` and the
	 * service change it at runtime; a `null` field there comes back to this default.
	 */
	style?: BgStyle;
}

export function createDotsBgPlugin(options: DotsBgPluginOptions = {}): UsketchPlugin {
	return {
		id: "usketch-plugin-bg-dots",
		name: "Dots Background",

		setup(ctx: PluginContext) {
			const state = createDotsState(
				resolveBgStyle(options.style, { color: DOT_COLOR, opacity: DOT_OPACITY }),
			);

			ctx.layers.register({
				id: "bg-dots",
				view3d: "tilt",
				order: 10,
				fixed: true,
				render: (renderCtx) => (
					<DotsBackground
						state={state}
						viewport={renderCtx.viewport}
						view3dOverscan={renderCtx.view3dOverscan}
					/>
				),
				renderExportBackground: (exportCtx) =>
					state.visible() ? renderDotsExportBackground(exportCtx, state.style()) : null,
			});

			const off = ctx.events.on<{ type: string }>("bg:set", ({ type }) => {
				state.setVisible(type === "dots");
			});

			// Dot color / opacity. Shared with bg-grid: without a `target` both apply it.
			const offStyle = ctx.events.on<BgStylePatch | undefined>("bg:set-style", (patch) => {
				if (bgStylePatchTargets(patch, DOTS_STYLE_TARGET)) state.setStyle(patch);
			});

			const unprovide = dotsBgService.provide(ctx.services, {
				getStyle: () => state.style(),
				setStyle: (patch) => state.setStyle(patch),
			});

			return () => {
				off();
				offStyle();
				unprovide();
				ctx.layers.unregister("bg-dots");
			};
		},
	};
}

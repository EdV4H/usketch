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
	GRID_COLOR,
	GRID_OPACITY,
	GRID_SIZE,
	renderGridExportBackground,
} from "./export-background.js";
import { PatternBox } from "./pattern-box.js";

/** The pattern name `bg:set-style`'s `target` uses for the grid. */
export const GRID_STYLE_TARGET = "grid";

/** The grid plugin's host-facing API (on `ctx.services` / `app.services`). */
export interface GridBgApi {
	/** The current line color / opacity. */
	getStyle(): ResolvedBgStyle;
	/** Change the line color / opacity (see {@link BgStylePatch}; `target` is ignored). */
	setStyle(patch: BgStylePatch): void;
}

export const gridBgService = defineService<GridBgApi>("usketch-plugin-bg-grid");

// ── Per-instance state (visibility, overscan, line style) ──

interface GridState {
	subscribe(cb: () => void): () => void;
	visible(): boolean;
	setVisible(v: boolean): void;
	overscan(): number;
	setOverscan(px: number): void;
	style(): ResolvedBgStyle;
	setStyle(patch: BgStylePatch | null | undefined): void;
}

function createGridState(defaultStyle: ResolvedBgStyle): GridState {
	let visible = true;
	// How far BEYOND the viewport box (in CSS px, all sides) to render the grid. Normally
	// 0 (grid fills the viewport). A consumer that reveals off-screen area — e.g. the
	// Mode 7 tilt, which shows content past the box — extends it so the grid stays under
	// that far content instead of stopping at the box edge. The core passes it as
	// `LayerRenderContext.view3dOverscan`; the `bg-grid:set-overscan` event is the older
	// way (kept until the next major).
	let overscan = 0;
	// The line color / opacity: the plugin's `style` option, changed at runtime by
	// `bg:set-style` / the service (e.g. lighter lines over a dark backdrop).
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
		overscan: () => overscan,
		setOverscan(px) {
			const next = Number.isFinite(px) && px > 0 ? Math.ceil(px) : 0;
			if (next === overscan) return;
			overscan = next;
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

function GridBackground({
	state,
	viewport,
	view3dOverscan = 0,
}: {
	state: GridState;
	viewport: LayerRenderContext["viewport"];
	/** The core's 3D overscan (`LayerRenderContext.view3dOverscan`). */
	view3dOverscan?: number;
}) {
	const show = useSyncExternalStore(state.subscribe, state.visible);
	// The larger of the core's value and the older `bg-grid:set-overscan` event's.
	const pad = Math.max(
		useSyncExternalStore(state.subscribe, state.overscan),
		Math.ceil(view3dOverscan),
	);
	const lineStyle = useSyncExternalStore(state.subscribe, state.style);
	const patternId = useId();
	if (!show) return null;

	const size = GRID_SIZE * viewport.zoom;
	return (
		<PatternBox
			viewport={viewport}
			pad={pad}
			cellSize={size}
			renderPattern={(offsetX, offsetY) => (
				<GridPattern
					id={patternId}
					size={size}
					offsetX={offsetX}
					offsetY={offsetY}
					lineStyle={lineStyle}
				/>
			)}
		/>
	);
}

function GridPattern({
	id,
	size,
	offsetX,
	offsetY,
	lineStyle,
}: {
	id: string;
	size: number;
	offsetX: number;
	offsetY: number;
	lineStyle: ResolvedBgStyle;
}) {
	return (
		<svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
			<defs>
				<pattern
					id={id}
					x={offsetX}
					y={offsetY}
					width={size}
					height={size}
					patternUnits="userSpaceOnUse"
				>
					<path
						d={`M ${size} 0 L 0 0 0 ${size}`}
						fill="none"
						stroke={lineStyle.color}
						strokeWidth={1}
						opacity={lineStyle.opacity}
					/>
				</pattern>
			</defs>
			<rect width="100%" height="100%" fill={`url(#${id})`} />
		</svg>
	);
}

// ── Plugin ──

export interface GridBgPluginOptions {
	/**
	 * The default line color / opacity (built-in: a light gray). `bg:set-style` and the
	 * service change it at runtime; a `null` field there comes back to this default.
	 */
	style?: BgStyle;
}

export function createGridBgPlugin(options: GridBgPluginOptions = {}): UsketchPlugin {
	return {
		id: "usketch-plugin-bg-grid",
		name: "Grid Background",

		setup(ctx: PluginContext) {
			const state = createGridState(
				resolveBgStyle(options.style, { color: GRID_COLOR, opacity: GRID_OPACITY }),
			);

			ctx.layers.register({
				id: "bg-grid",
				view3d: "tilt",
				order: 10,
				fixed: true,
				render: (renderCtx) => (
					<GridBackground
						state={state}
						viewport={renderCtx.viewport}
						view3dOverscan={renderCtx.view3dOverscan}
					/>
				),
				renderExportBackground: (exportCtx) =>
					state.visible() ? renderGridExportBackground(exportCtx, state.style()) : null,
			});

			const off = ctx.events.on<{ type: string }>("bg:set", ({ type }) => {
				state.setVisible(type === "grid");
			});

			// Line color / opacity. Shared with bg-dots: without a `target` both apply it.
			const offStyle = ctx.events.on<BgStylePatch | undefined>("bg:set-style", (patch) => {
				if (bgStylePatchTargets(patch, GRID_STYLE_TARGET)) state.setStyle(patch);
			});

			const unprovide = gridBgService.provide(ctx.services, {
				getStyle: () => state.style(),
				setStyle: (patch) => state.setStyle(patch),
			});

			// Let a consumer (e.g. the Mode 7 tilt) extend the grid past the viewport so
			// it stays under off-screen content instead of stopping at the box edge.
			const offOverscan = ctx.events.on<{ px: number }>("bg-grid:set-overscan", ({ px }) => {
				state.setOverscan(px);
			});

			// ── 背景切替を Action として公開（grid/dots プラグイン共通の bg:set を emit） ──
			const offAction = ctx.actions.register({
				id: "bg:set",
				label: "Background",
				group: "Background",
				params: [
					{
						name: "type",
						type: "enum",
						default: "grid",
						options: [
							{ value: "grid", label: "Grid" },
							{ value: "dots", label: "Dots" },
							{ value: "none", label: "None" },
						],
					},
				],
				run: ({ type }) => ctx.events.emit("bg:set", { type }),
			});

			return () => {
				off();
				offStyle();
				unprovide();
				offOverscan();
				offAction();
				ctx.layers.unregister("bg-grid");
			};
		},
	};
}

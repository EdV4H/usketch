import type {
	BgStyle,
	LayerRenderContext,
	PluginContext,
	ResolvedBgStyle,
	UsketchPlugin,
} from "@edv4h/usketch-shared";
import { resolveBgStyle } from "@edv4h/usketch-shared";
import { useId, useSyncExternalStore } from "react";
import {
	DOT_COLOR,
	DOT_OPACITY,
	DOT_RADIUS,
	DOT_SPACING,
	renderDotsExportBackground,
} from "./export-background.js";

// ── Shared visibility state ──

let visible = false;
// The dot color / opacity. The host can change it at runtime with `bg:set-style`;
// fields it leaves out fall back to `defaultStyle` (the plugin options, then the
// built-in look).
let defaultStyle: ResolvedBgStyle = { color: DOT_COLOR, opacity: DOT_OPACITY };
let style: ResolvedBgStyle = defaultStyle;
const listeners: Set<() => void> = new Set();

function notify() {
	for (const fn of listeners) fn();
}

function setVisible(v: boolean) {
	visible = v;
	notify();
}

function setStyle(next: BgStyle | undefined) {
	const resolved = resolveBgStyle(next, defaultStyle);
	if (resolved.color === style.color && resolved.opacity === style.opacity) return;
	style = resolved;
	notify();
}

function subscribe(cb: () => void): () => void {
	listeners.add(cb);
	return () => listeners.delete(cb);
}

function getVisible(): boolean {
	return visible;
}

function getStyle(): ResolvedBgStyle {
	return style;
}

// ── React component ──

function DotsBackground({ viewport }: { viewport: LayerRenderContext["viewport"] }) {
	const show = useSyncExternalStore(subscribe, getVisible);
	const dotStyle = useSyncExternalStore(subscribe, getStyle);
	const patternId = useId();
	if (!show) return null;

	const size = DOT_SPACING * viewport.zoom;
	const offsetX = viewport.x % size;
	const offsetY = viewport.y % size;
	const r = DOT_RADIUS * viewport.zoom;

	return (
		<div style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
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
		</div>
	);
}

// ── Plugin ──

export interface DotsBgPluginOptions {
	/**
	 * The default dot color / opacity (built-in: a light gray). `bg:set-style` overrides
	 * it at runtime; fields that event leaves out come back to this default.
	 */
	style?: BgStyle;
}

export function createDotsBgPlugin(options: DotsBgPluginOptions = {}): UsketchPlugin {
	return {
		id: "usketch-plugin-bg-dots",
		name: "Dots Background",

		setup(ctx: PluginContext) {
			// Reset to default hidden state
			visible = false;
			defaultStyle = resolveBgStyle(options.style, { color: DOT_COLOR, opacity: DOT_OPACITY });
			style = defaultStyle;

			ctx.layers.register({
				id: "bg-dots",
				view3d: "tilt",
				order: 10,
				fixed: true,
				render: (renderCtx) => <DotsBackground viewport={renderCtx.viewport} />,
				renderExportBackground: (exportCtx) =>
					visible ? renderDotsExportBackground(exportCtx, style) : null,
			});

			const off = ctx.events.on<{ type: string }>("bg:set", ({ type }) => {
				setVisible(type === "dots");
			});

			// Dot color / opacity (shared with bg-grid: each applies it to its own look).
			// Fields left out return to this plugin's default; `{}` resets.
			const offStyle = ctx.events.on<BgStyle | undefined>("bg:set-style", (next) => {
				setStyle(next);
			});

			return () => {
				off();
				offStyle();
				ctx.layers.unregister("bg-dots");
			};
		},
	};
}

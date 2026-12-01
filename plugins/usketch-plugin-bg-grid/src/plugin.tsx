import type {
	BgStyle,
	LayerRenderContext,
	PluginContext,
	ResolvedBgStyle,
	UsketchPlugin,
} from "@edv4h/usketch-shared";
import {
	flatPatternOffset,
	resolveBgStyle,
	rotatedPatternFrame,
	viewportRotation,
} from "@edv4h/usketch-shared";
import {
	type ReactElement,
	type RefObject,
	useId,
	useLayoutEffect,
	useRef,
	useState,
	useSyncExternalStore,
} from "react";
import {
	GRID_COLOR,
	GRID_OPACITY,
	GRID_SIZE,
	renderGridExportBackground,
} from "./export-background.js";

// ── Shared visibility + overscan state ──

let visible = true;
// How far BEYOND the viewport box (in CSS px, all sides) to render the grid. Normally
// 0 (grid fills the viewport). A consumer that reveals off-screen area — e.g. the Mode
// 7 tilt, which shows content past the box — extends it so the grid stays under that far
// content instead of stopping at the box edge. The core passes it as
// `LayerRenderContext.view3dOverscan`; the `bg-grid:set-overscan` event is the older way
// (kept until the next major).
let overscan = 0;
// The line color / opacity. The host can change it at runtime with `bg:set-style`
// (e.g. lighter lines over a dark backdrop); fields it leaves out fall back to
// `defaultStyle` (the plugin options, then the built-in look).
let defaultStyle: ResolvedBgStyle = { color: GRID_COLOR, opacity: GRID_OPACITY };
let style: ResolvedBgStyle = defaultStyle;
const listeners: Set<() => void> = new Set();

function notify() {
	for (const fn of listeners) fn();
}

function setVisible(v: boolean) {
	visible = v;
	notify();
}

function setOverscan(px: number) {
	const next = Number.isFinite(px) && px > 0 ? Math.ceil(px) : 0;
	if (next === overscan) return;
	overscan = next;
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

function getOverscan(): number {
	return overscan;
}

function getStyle(): ResolvedBgStyle {
	return style;
}

// ── React component ──

/** Track an element's size (needed only to rotate the grid about the screen center). */
function useBoxSize(ref: RefObject<HTMLDivElement | null>): { width: number; height: number } {
	const [size, setSize] = useState({ width: 0, height: 0 });
	useLayoutEffect(() => {
		const el = ref.current;
		if (!el) return;
		const measure = () => {
			const r = el.getBoundingClientRect();
			setSize((s) =>
				s.width === r.width && s.height === r.height ? s : { width: r.width, height: r.height },
			);
		};
		measure();
		if (typeof ResizeObserver === "undefined") return;
		const ro = new ResizeObserver(measure);
		ro.observe(el);
		return () => ro.disconnect();
	}, [ref]);
	return size;
}

function GridBackground({
	viewport,
	view3dOverscan = 0,
}: {
	viewport: LayerRenderContext["viewport"];
	/** The core's 3D overscan (`LayerRenderContext.view3dOverscan`). */
	view3dOverscan?: number;
}) {
	const show = useSyncExternalStore(subscribe, getVisible);
	// The larger of the core's value and the older `bg-grid:set-overscan` event's.
	const pad = Math.max(useSyncExternalStore(subscribe, getOverscan), Math.ceil(view3dOverscan));
	const lineStyle = useSyncExternalStore(subscribe, getStyle);
	const patternId = useId();
	// A stable, viewport-sized box: measured for the rotated case, and the positioning
	// parent of whichever grid box is drawn.
	const boxRef = useRef<HTMLDivElement | null>(null);
	const box = useBoxSize(boxRef);
	if (!show) return null;

	const size = GRID_SIZE * viewport.zoom;
	let grid: ReactElement | null;
	if (viewportRotation(viewport) !== 0) {
		// Camera rotation: a diagonal-sized square turned about the screen center,
		// phased so its lines land on world multiples (see rotatedPatternFrame).
		const f = rotatedPatternFrame(viewport, box.width, box.height, pad, size);
		grid = f && (
			<div
				style={{
					position: "absolute",
					left: f.left,
					top: f.top,
					width: f.side,
					height: f.side,
					transform: `rotate(${f.rotation}deg)`,
					transformOrigin: "50% 50%",
				}}
			>
				<GridPattern
					id={patternId}
					size={size}
					offsetX={f.offsetX}
					offsetY={f.offsetY}
					lineStyle={lineStyle}
				/>
			</div>
		);
	} else {
		// The grid box is inset by `-pad` on every side (extends past the viewport). Its
		// user-space origin therefore sits at box(-pad,-pad), so a world-0 line that is at
		// box `viewport.x` is at grid-space `viewport.x + pad`; keep the pattern phase on
		// world multiples by shifting the offset accordingly (see flatPatternOffset).
		const { offsetX, offsetY } = flatPatternOffset(viewport, pad, size);
		grid = (
			<div style={{ position: "absolute", inset: -pad }}>
				<GridPattern
					id={patternId}
					size={size}
					offsetX={offsetX}
					offsetY={offsetY}
					lineStyle={lineStyle}
				/>
			</div>
		);
	}

	return (
		<div ref={boxRef} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
			{grid}
		</div>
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
	 * The default line color / opacity (built-in: a light gray). `bg:set-style` overrides
	 * it at runtime; fields that event leaves out come back to this default.
	 */
	style?: BgStyle;
}

export function createGridBgPlugin(options: GridBgPluginOptions = {}): UsketchPlugin {
	return {
		id: "usketch-plugin-bg-grid",
		name: "Grid Background",

		setup(ctx: PluginContext) {
			// Reset to defaults
			visible = true;
			overscan = 0;
			defaultStyle = resolveBgStyle(options.style, { color: GRID_COLOR, opacity: GRID_OPACITY });
			style = defaultStyle;

			ctx.layers.register({
				id: "bg-grid",
				view3d: "tilt",
				order: 10,
				fixed: true,
				render: (renderCtx) => (
					<GridBackground viewport={renderCtx.viewport} view3dOverscan={renderCtx.view3dOverscan} />
				),
				renderExportBackground: (exportCtx) =>
					visible ? renderGridExportBackground(exportCtx, style) : null,
			});

			const off = ctx.events.on<{ type: string }>("bg:set", ({ type }) => {
				setVisible(type === "grid");
			});

			// Line color / opacity (shared with bg-dots: each applies it to its own look).
			// Fields left out return to this plugin's default; `{}` resets.
			const offStyle = ctx.events.on<BgStyle | undefined>("bg:set-style", (next) => {
				setStyle(next);
			});

			// Let a consumer (e.g. the Mode 7 tilt) extend the grid past the viewport so
			// it stays under off-screen content instead of stopping at the box edge.
			const offOverscan = ctx.events.on<{ px: number }>("bg-grid:set-overscan", ({ px }) => {
				setOverscan(px);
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
				offOverscan();
				offAction();
				ctx.layers.unregister("bg-grid");
			};
		},
	};
}

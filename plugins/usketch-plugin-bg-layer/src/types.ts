import type { BoundingBox, Viewport } from "@edv4h/usketch-shared";
import type { ReactElement } from "react";

/**
 * How a backdrop moves:
 * - `world`  … anchored to the board: it pans and zooms with the shapes (tiled patterns).
 * - `screen` … fixed to the screen like wallpaper: the board moves over it.
 */
export type BackdropAnchor = "world" | "screen";

/** What the board's backdrop is. The host stores it (e.g. per page) and hands it over via a {@link BackdropSource}. */
export interface BackdropSpec {
	/** A registered {@link BackdropKind} id (`"color"`, `"image"`, or one the host added). */
	kind: string;
	/** Kind-specific parameters (validated by the kind). */
	params?: unknown;
	/** How it moves. Left out (or not supported by the kind), the kind's `defaultAnchor`. */
	anchor?: BackdropAnchor;
	/**
	 * 0–1: how much to wash the backdrop out under a {@link dimColor} veil, so shapes and
	 * the grid stay readable over a busy image. Left out = 0.
	 */
	dim?: number;
	/** The veil color for {@link dim}. Left out = white. */
	dimColor?: string;
}

/** Where the plugin reads the current backdrop from (and is told it changed). */
export interface BackdropSource {
	get(): BackdropSpec | null;
	subscribe(listener: () => void): () => void;
}

/** Input to {@link BackdropKind.render}. */
export interface BackdropRenderContext<P = unknown> {
	params: P;
	anchor: BackdropAnchor;
	viewport: Viewport;
	/**
	 * How far past the screen (px, every side) to draw while the board is in 3D, so the
	 * backdrop stays under far ground. 0 on the flat board.
	 */
	overscan: number;
	/**
	 * Animated kinds must stand still: the host asked (`setPaused`) or the page is hidden.
	 * Kinds should also honor {@link reducedMotion}.
	 */
	paused: boolean;
	/** The viewer prefers reduced motion (`prefers-reduced-motion: reduce`). */
	reducedMotion: boolean;
}

/** Input to {@link BackdropKind.renderExport}. */
export interface BackdropExportContext<P = unknown> {
	params: P;
	anchor: BackdropAnchor;
	/** The exported region in board coordinates. */
	rect: BoundingBox;
	/** The zoom to draw at (`1` = as seen at 100%). */
	zoom: number;
	/** Unique prefix for SVG ids. */
	idPrefix: string;
}

/** One way to draw a backdrop. The host registers its own (patterns, effects…). */
export interface BackdropKind<P = unknown> {
	/** Anchors this kind can draw. */
	anchors: readonly BackdropAnchor[];
	/** The anchor used when the spec has none (or one this kind can't draw). */
	defaultAnchor: BackdropAnchor;
	/**
	 * Turn the spec's raw `params` into this kind's params, or `null` when they are
	 * unusable (the backdrop is then not drawn). Left out, `params` is passed as is.
	 */
	parseParams?(raw: unknown): P | null;
	/**
	 * Draw into a screen-sized box (a `fixed` layer). For `world`, keep the drawing on
	 * world coordinates (see `BackdropPatternBox` for tiled patterns). Called as a React
	 * component body (one component per kind), so it may use hooks.
	 */
	render(ctx: BackdropRenderContext<P>): ReactElement | null;
	/**
	 * SVG in BOARD coordinates covering `ctx.rect`, for region exports. Left out, the
	 * backdrop is not exported (e.g. an animation).
	 */
	renderExport?(ctx: BackdropExportContext<P>): ReactElement | null;
}

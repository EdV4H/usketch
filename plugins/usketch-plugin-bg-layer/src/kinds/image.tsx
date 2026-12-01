import { type ReactElement, useId, useMemo } from "react";
import { BackdropPatternBox } from "../pattern-box.js";
import type { BackdropExportContext, BackdropKind, BackdropRenderContext } from "../types.js";

/** How a screen-anchored image fills the screen. A world-anchored image always tiles. */
export type ImageBackdropFit = "tile" | "cover" | "contain";

export interface ImageBackdropParams {
	/** The stored `src` (before `resolveSrc`). */
	src: string;
	/** The URL to load: `src` through `resolveSrc`, checked by {@link isImageBackdropSrc}. */
	url: string;
	fit: ImageBackdropFit;
	/**
	 * The size of one tile: board units for `world`, screen px for `screen`. The tile is
	 * square; the image is fitted into it (`xMidYMid meet`).
	 */
	tileSize: number;
}

export const DEFAULT_IMAGE_TILE_SIZE = 256;
const MIN_TILE_SIZE = 8;
const MAX_TILE_SIZE = 8192;

const FITS: readonly ImageBackdropFit[] = ["tile", "cover", "contain"];

/** Whether `src` is a URL an image backdrop may load. */
export function isImageBackdropSrc(src: unknown): src is string {
	if (typeof src !== "string" || src === "") return false;
	return /^(https?:|blob:)/i.test(src) || /^data:image\//i.test(src);
}

const isDataImage = (src: string) => /^data:image\//i.test(src);

export interface ImageBackdropKindOptions {
	/**
	 * Turn the stored `src` into the URL to load (e.g. sign it, or map an asset id).
	 * Return `undefined` to not draw (nothing is drawn, dim veil included). When the
	 * answer changes later (an asset finished loading), call the service's `refresh()`.
	 * Left out, the stored `src` is used.
	 */
	resolveSrc?: (src: string) => string | undefined;
	/**
	 * The URL to put in a region export. Exporters that rasterize the SVG through an
	 * `<img>` don't load outside resources, so only `data:image/…` URLs show up there.
	 * Return one (e.g. from a cache the host filled) or `undefined` to leave the image
	 * out of the export. Left out, the loaded URL is exported only when it already is a
	 * `data:image/…` URL.
	 */
	resolveExportSrc?: (params: ImageBackdropParams) => string | undefined;
}

/** A CSS `url("…")` with the string escaped for CSS. */
export function cssUrl(src: string): string {
	const escaped = src.replace(
		/["\\\n\r\f\u2028\u2029]/g,
		(c) => `\\${c.charCodeAt(0).toString(16)} `,
	);
	return `url("${escaped}")`;
}

const preserveAspectRatio = (fit: ImageBackdropFit) =>
	fit === "cover" ? "xMidYMid slice" : "xMidYMid meet";

function WorldTiles({ ctx }: { ctx: BackdropRenderContext<ImageBackdropParams> }) {
	const id = useId();
	const cell = ctx.params.tileSize * ctx.viewport.zoom;
	return (
		<BackdropPatternBox
			viewport={ctx.viewport}
			pad={ctx.overscan}
			cellSize={cell}
			renderPattern={(offsetX, offsetY) => (
				<svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
					<defs>
						<pattern
							id={id}
							x={offsetX}
							y={offsetY}
							width={cell}
							height={cell}
							patternUnits="userSpaceOnUse"
						>
							<image
								href={ctx.params.url}
								width={cell}
								height={cell}
								preserveAspectRatio="xMidYMid meet"
							/>
						</pattern>
					</defs>
					<rect width="100%" height="100%" fill={`url(#${id})`} />
				</svg>
			)}
		/>
	);
}

function ScreenWallpaper({ ctx }: { ctx: BackdropRenderContext<ImageBackdropParams> }) {
	const { url, fit, tileSize } = ctx.params;
	// The screen layer re-renders on every viewport change; build the (possibly huge
	// data: URL) style only when the image or its fit changes.
	const style = useMemo(
		() => ({
			position: "absolute" as const,
			pointerEvents: "none" as const,
			backgroundImage: cssUrl(url),
			backgroundRepeat: fit === "tile" ? "repeat" : "no-repeat",
			backgroundPosition: "center",
			backgroundSize: fit === "tile" ? `${tileSize}px ${tileSize}px` : fit,
		}),
		[url, fit, tileSize],
	);
	return <div style={{ ...style, inset: -ctx.overscan }} />;
}

function renderImageExport(
	ctx: BackdropExportContext<ImageBackdropParams>,
	href: string,
): ReactElement {
	const { rect, params } = ctx;
	if (ctx.anchor === "world" || params.fit === "tile") {
		// World tiles keep their board size and sit on board multiples. Screen tiles are
		// screen px (`tileSize / zoom` board units at the capture zoom) centered on the
		// region, as `background-position: center` centers them on the screen.
		const world = ctx.anchor === "world";
		const size = world ? params.tileSize : params.tileSize / (ctx.zoom > 0 ? ctx.zoom : 1);
		const x = world ? 0 : rect.x + rect.width / 2 - size / 2;
		const y = world ? 0 : rect.y + rect.height / 2 - size / 2;
		const id = `${ctx.idPrefix}-tile`;
		return (
			<g>
				<defs>
					<pattern id={id} x={x} y={y} width={size} height={size} patternUnits="userSpaceOnUse">
						<image href={href} width={size} height={size} preserveAspectRatio="xMidYMid meet" />
					</pattern>
				</defs>
				<rect x={rect.x} y={rect.y} width={rect.width} height={rect.height} fill={`url(#${id})`} />
			</g>
		);
	}
	// A screen wallpaper has no board position: fit it to the exported region.
	return (
		<image
			href={href}
			x={rect.x}
			y={rect.y}
			width={rect.width}
			height={rect.height}
			preserveAspectRatio={preserveAspectRatio(params.fit)}
		/>
	);
}

/**
 * An image: tiled on the board (`world`), or wallpaper on the screen (`screen`:
 * `tile` / `cover` / `contain`).
 */
export function createImageBackdropKind(
	options: ImageBackdropKindOptions = {},
): BackdropKind<ImageBackdropParams> {
	return {
		anchors: ["screen", "world"],
		defaultAnchor: "screen",
		parseParams: (raw) => {
			if (!raw || typeof raw !== "object") return null;
			const r = raw as Record<string, unknown>;
			if (typeof r.src !== "string" || r.src === "") return null;
			const url = options.resolveSrc ? options.resolveSrc(r.src) : r.src;
			if (!isImageBackdropSrc(url)) return null;
			const fit = FITS.includes(r.fit as ImageBackdropFit) ? (r.fit as ImageBackdropFit) : "cover";
			const tileSize =
				typeof r.tileSize === "number" && Number.isFinite(r.tileSize)
					? Math.min(MAX_TILE_SIZE, Math.max(MIN_TILE_SIZE, r.tileSize))
					: DEFAULT_IMAGE_TILE_SIZE;
			return { src: r.src, url, fit, tileSize };
		},
		render: (ctx) =>
			ctx.anchor === "world" ? <WorldTiles ctx={ctx} /> : <ScreenWallpaper ctx={ctx} />,
		renderExport: (ctx) => {
			const href = options.resolveExportSrc
				? options.resolveExportSrc(ctx.params)
				: isDataImage(ctx.params.url)
					? ctx.params.url
					: undefined;
			if (!isImageBackdropSrc(href)) return null;
			return renderImageExport(ctx, href);
		},
	};
}

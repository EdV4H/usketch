import { useId } from "react";
import { BackdropPatternBox } from "../pattern-box.js";
import type { BackdropExportContext, BackdropKind, BackdropRenderContext } from "../types.js";

/** How a screen-anchored image fills the screen. A world-anchored image always tiles. */
export type ImageBackdropFit = "tile" | "cover" | "contain";

export interface ImageBackdropParams {
	/** `https:` / `http:` / `data:image/…` / `blob:` URL. */
	src: string;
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

export interface ImageBackdropKindOptions {
	/**
	 * Turn the stored `src` into the URL to load (e.g. sign it, or map an asset id).
	 * Return `undefined` to not draw. Left out, the stored `src` is used.
	 */
	resolveSrc?: (src: string) => string | undefined;
}

function parseImageParams(raw: unknown): ImageBackdropParams | null {
	if (!raw || typeof raw !== "object") return null;
	const r = raw as Record<string, unknown>;
	if (typeof r.src !== "string" || r.src === "") return null;
	const fit = FITS.includes(r.fit as ImageBackdropFit) ? (r.fit as ImageBackdropFit) : "cover";
	const tileSize =
		typeof r.tileSize === "number" && Number.isFinite(r.tileSize)
			? Math.min(MAX_TILE_SIZE, Math.max(MIN_TILE_SIZE, r.tileSize))
			: DEFAULT_IMAGE_TILE_SIZE;
	return { src: r.src, fit, tileSize };
}

const preserveAspectRatio = (fit: ImageBackdropFit) =>
	fit === "cover" ? "xMidYMid slice" : "xMidYMid meet";

function WorldTiles({
	src,
	tileSize,
	ctx,
}: {
	src: string;
	tileSize: number;
	ctx: BackdropRenderContext<ImageBackdropParams>;
}) {
	const id = useId();
	const cell = tileSize * ctx.viewport.zoom;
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
							<image href={src} width={cell} height={cell} preserveAspectRatio="xMidYMid meet" />
						</pattern>
					</defs>
					<rect width="100%" height="100%" fill={`url(#${id})`} />
				</svg>
			)}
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
	const resolve = (src: string): string | undefined => {
		const url = options.resolveSrc ? options.resolveSrc(src) : src;
		return isImageBackdropSrc(url) ? url : undefined;
	};
	return {
		anchors: ["screen", "world"],
		defaultAnchor: "screen",
		parseParams: parseImageParams,
		render: (ctx) => {
			const src = resolve(ctx.params.src);
			if (!src) return null;
			if (ctx.anchor === "world") {
				return <WorldTiles src={src} tileSize={ctx.params.tileSize} ctx={ctx} />;
			}
			const { fit, tileSize } = ctx.params;
			return (
				<div
					style={{
						position: "absolute",
						inset: -ctx.overscan,
						pointerEvents: "none",
						backgroundImage: `url(${JSON.stringify(src)})`,
						backgroundRepeat: fit === "tile" ? "repeat" : "no-repeat",
						backgroundPosition: "center",
						backgroundSize: fit === "tile" ? `${tileSize}px ${tileSize}px` : fit,
					}}
				/>
			);
		},
		renderExport: (ctx: BackdropExportContext<ImageBackdropParams>) => {
			const src = resolve(ctx.params.src);
			if (!src) return null;
			const { rect } = ctx;
			if (ctx.anchor === "world" || ctx.params.fit === "tile") {
				// World tiles keep their board size. Screen tiles are screen px, i.e.
				// `tileSize / zoom` board units at the capture zoom.
				const size =
					ctx.anchor === "world"
						? ctx.params.tileSize
						: ctx.params.tileSize / (ctx.zoom > 0 ? ctx.zoom : 1);
				const id = `${ctx.idPrefix}-tile`;
				return (
					<g>
						<defs>
							<pattern id={id} x={0} y={0} width={size} height={size} patternUnits="userSpaceOnUse">
								<image href={src} width={size} height={size} preserveAspectRatio="xMidYMid meet" />
							</pattern>
						</defs>
						<rect
							x={rect.x}
							y={rect.y}
							width={rect.width}
							height={rect.height}
							fill={`url(#${id})`}
						/>
					</g>
				);
			}
			// A screen wallpaper has no board position: fit it to the exported region.
			return (
				<image
					href={src}
					x={rect.x}
					y={rect.y}
					width={rect.width}
					height={rect.height}
					preserveAspectRatio={preserveAspectRatio(ctx.params.fit)}
				/>
			);
		},
	};
}

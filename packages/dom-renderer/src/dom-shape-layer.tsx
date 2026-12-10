import type {
	BoundingBox,
	LayerRenderContext,
	ShapeData,
	ShapeRegistry,
} from "@edv4h/usketch-shared";
import {
	isShapeContainer,
	isShapeOutsideViewport,
	readShapeRenderFx,
	renderFxStyle,
	safeRotation,
	scaleRectAboutCenter,
} from "@edv4h/usketch-shared";
import { type ComponentType, memo, useMemo } from "react";
import { LodFallback } from "./lod-fallback.js";

/**
 * Reorder shapes so that each child appears immediately after its parent container,
 * while preserving the relative order within each sibling group. The input must
 * already be sorted by z-order (e.g. zIndex ascending).
 *
 * Rationale: DOM z-ordering is controlled by source order + zIndex; parents
 * must render before their children so the child elements appear on top. Using
 * a stable group-by-parent pass keeps the zIndex-based order within siblings intact.
 */
export function stableParentSort(sorted: readonly ShapeData[]): readonly ShapeData[] {
	// Group children by parentId (preserving order from `sorted`)
	let childrenByParent: Map<string, ShapeData[]> | null = null;
	const topLevel: ShapeData[] = [];
	for (const shape of sorted) {
		const parentId =
			typeof shape.parentId === "string" && shape.parentId.length > 0 ? shape.parentId : null;
		if (parentId === null) {
			topLevel.push(shape);
		} else {
			childrenByParent ??= new Map();
			let bucket = childrenByParent.get(parentId);
			if (!bucket) {
				bucket = [];
				childrenByParent.set(parentId, bucket);
			}
			bucket.push(shape);
		}
	}
	// No shape has a parent: the z-order is already the render order. This runs on
	// every drag frame (the store hands out a new sorted array per update), so skip
	// building a second array for the common all-top-level board.
	if (childrenByParent === null) return sorted;
	const byParent = childrenByParent;

	// Recursive emit: parent first, then its children (each child may also be a parent)
	const result: ShapeData[] = [];
	function emit(shape: ShapeData) {
		result.push(shape);
		const children = byParent.get(shape.id);
		if (children) {
			for (const child of children) emit(child);
		}
	}
	for (const shape of topLevel) emit(shape);

	// Append orphaned children (whose parent is missing, or in a parent cycle) in their
	// original order. Each shape is emitted at most once, so there are none when every
	// shape was emitted — the common case, which then skips building the id set.
	if (result.length < sorted.length) {
		const emittedIds = new Set(result.map((s) => s.id));
		for (const shape of sorted) {
			if (!emittedIds.has(shape.id)) result.push(shape);
		}
	}
	return result;
}

/**
 * The region outside which shapes are not rendered at all: `viewportBounds` scaled
 * by `ratio` about its center, then grown by `padPx` screen px on every side (a 3D
 * view showing content past the viewport). `null` while the canvas is unmeasured
 * (nothing is culled then).
 */
export function cullRegion(
	viewportBounds: BoundingBox,
	ratio: number,
	padPx: number,
	zoom: number,
): BoundingBox | null {
	if (viewportBounds.width <= 0 || viewportBounds.height <= 0) return null;
	const scaled = scaleRectAboutCenter(viewportBounds, ratio);
	const pad = padPx > 0 && zoom > 0 ? padPx / zoom : 0;
	return {
		x: scaled.x - pad,
		y: scaled.y - pad,
		width: scaled.width + 2 * pad,
		height: scaled.height + 2 * pad,
	};
}

/**
 * A shape's own drawing, as the DOM layer paints it inside its box: an HTML shape's
 * `render` as-is, an SVG shape's wrapped in an `<svg>` whose viewBox maps the shape's
 * world box onto it. Exported so other layers that draw a shape elsewhere (e.g. stood
 * up in 3D) look exactly the same. The caller supplies the positioned box around it.
 */
export function ShapeContent({
	shape,
	def,
}: {
	shape: ShapeData;
	def: { render: (data: ShapeData) => React.ReactElement; renderTarget?: string };
}): React.ReactElement {
	if (def.renderTarget === "html") return def.render(shape);
	// For SVG shapes with zero width or height, use a minimum viewBox size
	// to avoid NaN from SVG coordinate scaling (e.g. horizontal/vertical lines,
	// groups with no children, connectors between aligned shapes).
	const svgW = Math.max(shape.width, 1);
	const svgH = Math.max(shape.height, 1);
	return (
		<svg
			width={svgW}
			height={svgH}
			viewBox={`${shape.x} ${shape.y} ${svgW} ${svgH}`}
			style={{ display: "block", overflow: "visible" }}
		>
			{def.render(shape)}
		</svg>
	);
}

// When dragging shapes onto a frame (drop target detected), boost their
// zIndex so they render above the frame's opaque background.
// Only applied when a drop target is active, not during normal selection.
const DROP_TARGET_Z_BOOST = 100_000;

/**
 * 1 シェイプ分のラッパ。`React.memo` で囲み、props が参照的に等しいフレームでは
 * `def.render` の再実行と再 reconcile をスキップする。
 *
 * ストアは未変更シェイプのオブジェクト参照を保持する（`updateShape` は対象 1 件だけ
 * 新オブジェクトに差し替える）ため、ドラッグ中の 1 件以外は `shape` 参照が変わらず、
 * デフォルトの shallow 比較でそのまま再描画を回避できる（プラグイン側の memo 実装は不要）。
 */
const ShapeWrapper = memo(function ShapeWrapper({
	shape,
	index,
	selected,
	overDropTarget,
	isContainer,
	def,
}: {
	shape: ShapeData;
	index: number;
	selected: boolean;
	overDropTarget: boolean;
	/** Whether this instance is a container (`ShapeDefinition.container`, see `isShapeContainer`). */
	isContainer: boolean;
	def: { render: (data: ShapeData) => React.ReactElement; renderTarget?: string };
}) {
	const bounds = { x: shape.x, y: shape.y, width: shape.width, height: shape.height };
	const rotation = safeRotation(shape.rotation);
	// Render-only effects (animation): fade / scale on the wrapper.
	const fx = renderFxStyle(readShapeRenderFx(shape));
	const transform =
		[rotation ? `rotate(${rotation}deg)` : "", fx.scale ?? ""].filter(Boolean).join(" ") ||
		undefined;

	// Containers use pointerEvents: none to let children receive clicks
	const boosted = selected && !isContainer && overDropTarget;

	return (
		<div
			data-shape-id={shape.id}
			style={{
				position: "absolute",
				left: bounds.x,
				top: bounds.y,
				width: bounds.width,
				height: bounds.height,
				zIndex: boosted ? index + DROP_TARGET_Z_BOOST : index,
				pointerEvents: isContainer ? "none" : "auto",
				transform,
				transformOrigin: "center center",
				opacity: fx.opacity,
			}}
		>
			<ShapeContent shape={shape} def={def} />
		</div>
	);
});

/**
 * LOD 表示の 1 シェイプ分。`ShapeWrapper` と同じく `React.memo` で囲み、`shape` 参照と
 * `Simplified` が変わらないフレームでは再描画をスキップする。
 *
 * 画面外のシェイプはすべてここを通るため、memo が無いとパン・ズームの毎フレームや、
 * 別のシェイプを 1 件ドラッグしただけでも、画面外のシェイプ全件の simplifiedComponent が
 * 再実行されていた。
 */
const LodShape = memo(function LodShape({
	shape,
	Simplified,
}: {
	shape: ShapeData;
	Simplified: ComponentType<{ shape: ShapeData }>;
}) {
	return <Simplified shape={shape} />;
});

export function DomShapeLayer({
	ctx,
	shapeRegistry,
	claimedIds,
	dropTargetId,
	viewportLod = true,
	viewportLodRatio = 1.2,
	viewportCull = true,
	viewportCullRatio = 2,
	cullPadPx = 0,
	hiddenIds,
}: {
	ctx: LayerRenderContext;
	shapeRegistry: ShapeRegistry;
	/** Shape IDs already claimed by another renderer (e.g. GPU). These are skipped. */
	claimedIds?: ReadonlySet<string>;
	/** Frame/group ID that the dragged shapes are hovering over. */
	dropTargetId?: string | null;
	/** Render shapes outside the (scaled) viewport in simplified LOD form. */
	viewportLod?: boolean;
	/** Full-detail region as a multiple of the viewport (1.2 = 120%). See isShapeOutsideViewport. */
	viewportLodRatio?: number;
	/** Don't render shapes outside `viewportCullRatio` × the viewport at all. */
	viewportCull?: boolean;
	/**
	 * Cull region as a multiple of the viewport (2 = 200%). While `viewportLod` is on it
	 * is never below `viewportLodRatio` (shapes between the two render simplified).
	 */
	viewportCullRatio?: number;
	/** Extra screen px around the cull region (content a 3D view shows past the viewport). */
	cullPadPx?: number;
	/** Shapes another layer draws instead right now (see `HIDE_SHAPES_EVENT`). */
	hiddenIds?: ReadonlySet<string>;
}) {
	// Parents-before-children order only depends on the shapes, not the viewport, so
	// it is not redone on every pan / zoom frame.
	const shapes = useMemo(() => stableParentSort(ctx.shapesSorted), [ctx.shapesSorted]);

	// `gpu-only` mode: hide the DOM layer entirely (reserved for future use).
	if (ctx.renderMode === "gpu-only") return null;

	// Off-screen shapes beyond the cull region aren't mounted: even simplified, every
	// mounted node is walked and painted again on each pan / zoom frame.
	const culling = viewportCull
		? cullRegion(
				ctx.viewportBounds,
				viewportLod ? Math.max(viewportCullRatio, viewportLodRatio) : viewportCullRatio,
				cullPadPx,
				ctx.viewport.zoom,
			)
		: null;

	// Past the viewport, shapes render simplified. A 3D view shows the board past the
	// viewport (`cullPadPx`): those shapes are in view, so the region grows with it.
	const lodRegion =
		viewportLod && cullPadPx > 0
			? cullRegion(ctx.viewportBounds, viewportLodRatio, cullPadPx, ctx.viewport.zoom)
			: null;
	const outsideLod = (shape: ShapeData): boolean =>
		lodRegion
			? isShapeOutsideViewport(shape, lodRegion, 1)
			: isShapeOutsideViewport(shape, ctx.viewportBounds, viewportLodRatio);

	// Global LOD (zoom/count/fps): every shape renders simplified.
	const globalLod = ctx.renderMode === "lod";
	// GPU is "active" only when it is both enabled (non-interactive mode) AND has
	// actually claimed shapes (`claimedIds` is set — the plugin passes `undefined`
	// when the GPU claimed nothing). This keeps DOM as the fallback in DOM-only
	// setups (or before the first GPU claim): otherwise GPU-capable shapes like
	// `freedraw` would be skipped here yet never drawn by GPU, i.e. vanish. In
	// `interactive` mode any lingering claimedIds from a previous pass are ignored
	// so DOM owns the full shape set.
	const gpuActive = ctx.renderMode !== "interactive" && claimedIds !== undefined;
	const effectiveClaimedIds = gpuActive ? claimedIds : undefined;

	return (
		<div data-layer="shapes">
			{shapes.map((shape, index) => {
				// Skip invalid shapes (e.g. leaked Yjs internal objects)
				if (!shape || typeof shape.id !== "string" || typeof shape.type !== "string") {
					return null;
				}
				// Skip shapes claimed by another renderer (lod mode only)
				if (effectiveClaimedIds?.has(shape.id)) {
					return null;
				}
				// Skip shapes another layer draws in their place (e.g. stood up in 3D).
				if (hiddenIds?.has(shape.id)) return null;
				const def = shapeRegistry.get(shape.type);
				if (culling && isShapeOutsideViewport(shape, culling, 1)) return null;
				// LOD when the global mode says so, OR (per-shape) when the shape sits
				// outside the scaled viewport — off-screen shapes render simplified.
				const isLod = globalLod || (viewportLod && outsideLod(shape));
				// LOD mode: render the shape's simplifiedComponent (or LodFallback)
				// instead of its full component. The simplifiedComponent is
				// responsible for its own positioning (it receives the full
				// ShapeData and uses shape.x/y directly), so no wrapper div is
				// needed — a wrapper without position:absolute would break
				// zIndex stacking anyway.
				//
				// Skip shapes the GPU is drawing this frame (only when GPU is active);
				// otherwise render the simplified DOM form. Deferring to GPU in
				// `interactive` mode would blank the shape since GPU isn't rendering.
				if (isLod) {
					if (def?.gpuPrimitive && gpuActive) return null;
					const Simplified = def?.simplifiedComponent ?? LodFallback;
					return <LodShape key={shape.id} shape={shape} Simplified={Simplified} />;
				}
				if (!def) {
					const sx = shape.x || 0;
					const sy = shape.y || 0;
					const sw = shape.width || 0;
					const sh = shape.height || 0;
					const fbW = Math.max(sw, 1);
					const fbH = Math.max(sh, 1);
					const fbRotation = safeRotation(shape.rotation);
					return (
						<div
							key={shape.id}
							style={{
								position: "absolute",
								left: sx,
								top: sy,
								width: sw,
								height: sh,
								zIndex: index,
								pointerEvents: "auto",
								transform: fbRotation ? `rotate(${fbRotation}deg)` : undefined,
								transformOrigin: "center center",
							}}
						>
							<svg
								width={fbW}
								height={fbH}
								viewBox={`${sx} ${sy} ${fbW} ${fbH}`}
								style={{ display: "block", overflow: "visible" }}
							>
								<rect
									x={sx}
									y={sy}
									width={sw}
									height={sh}
									fill="rgba(200,200,200,0.3)"
									stroke="#999"
									strokeWidth={1}
									strokeDasharray="4 2"
								/>
								<text
									x={sx + sw / 2}
									y={sy + sh / 2}
									textAnchor="middle"
									dominantBaseline="central"
									fontSize={11}
									fill="#999"
								>
									{shape.type}
								</text>
							</svg>
						</div>
					);
				}
				// `overDropTarget` only affects `boosted` when the shape is selected,
				// so gate it on selection here. This keeps the prop stably `false` for
				// non-selected shapes, preserving the memo skip when the drop target
				// toggles — only the selected shape(s) re-render.
				const selected = ctx.selection.has(shape.id);
				return (
					<ShapeWrapper
						key={shape.id}
						shape={shape}
						index={index}
						selected={selected}
						overDropTarget={selected && !!dropTargetId}
						isContainer={isShapeContainer(def, shape)}
						def={def}
					/>
				);
			})}
		</div>
	);
}

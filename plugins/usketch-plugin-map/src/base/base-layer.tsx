// BaseAreaLayer — the HEADLESS territory (領域) overlay. It derives each base's
// region from the synced `base-map` shape + terrain, then hands the drawing to the
// host's `territory.region.render` (area, world coords) and `territory.label.render`
// (label, screen coords). The layer owns positioning, viewport-follow, z-order,
// `show`-gating and redraw; it draws NOTHING on its own. Without render hooks the
// overlay is invisible (data + scaffold only) — the demo app / host provides the look.
import type { BoardStore, RenderMode } from "@edv4h/usketch-shared";
import { type ReactElement, type ReactNode, useEffect, useRef, useState } from "react";
import { layerOverflow } from "../map-layer.js";
import { MAP_TOOL_ID } from "../map-tool-id.js";
import { useMapToolState } from "../tool-state.js";
import type { BaseInfo } from "./base-map-shape.js";
import { type BaseRegionAnchor, baseRegionAnchors, baseRegions, getBaseMap } from "./base-ops.js";
import { useBaseState } from "./base-state.js";
import { computeTerritory, type Territory } from "./territory.js";
import type { ResolvedTerritoryStyle } from "./territory-style.js";

/**
 * What the host's render hooks drew for one territory. None of it depends on the
 * camera, so it is reused while the territory, bases, tile and hooks are the same:
 * a pan or an unrelated store change then only moves the layer, and React skips
 * the unchanged region / label subtrees instead of diffing one node per cell.
 */
interface DrawnTerritory {
	territory: Territory;
	bases: Record<string, BaseInfo>;
	tile: number;
	regionRender: ResolvedTerritoryStyle["region"]["render"];
	labelRender: ResolvedTerritoryStyle["label"]["render"];
	worldNodes: ReactElement[];
	labels: { anchor: BaseRegionAnchor; content: ReactNode }[];
}

function drawTerritory(
	territory: Territory,
	bases: Record<string, BaseInfo>,
	tile: number,
	style: ResolvedTerritoryStyle,
): DrawnTerritory {
	const regionRender = style.region.render;
	const labelRender = style.label.render;
	// Area: host draws each region in WORLD coords; the layer applies the viewport
	// transform (so it gets follow + z-order + gating for free).
	const worldNodes: ReactElement[] = [];
	if (regionRender) {
		for (const region of baseRegions(territory, bases, tile)) {
			const node = regionRender(region);
			if (node != null) worldNodes.push(<g key={`region-${region.baseId}`}>{node}</g>);
		}
	}
	// Labels: host draws the content; the layer positions it at the region centre
	// (screen coords, so it stays crisp + constant size).
	const labels: DrawnTerritory["labels"] = [];
	if (labelRender) {
		for (const anchor of baseRegionAnchors(territory, bases, tile)) {
			const content = labelRender(anchor);
			if (content != null) labels.push({ anchor, content });
		}
	}
	return { territory, bases, tile, regionRender, labelRender, worldNodes, labels };
}

export function BaseAreaLayer({
	store,
	renderMode: _renderMode,
	style,
}: {
	store: BoardStore;
	renderMode?: RenderMode;
	style: ResolvedTerritoryStyle;
}) {
	const tool = useMapToolState();
	const baseState = useBaseState();
	const [, force] = useState(0);
	const rafRef = useRef(0);
	const drawnRef = useRef<DrawnTerritory | null>(null);

	useEffect(() => {
		const rerender = () => {
			cancelAnimationFrame(rafRef.current);
			rafRef.current = requestAnimationFrame(() => force((n) => n + 1));
		};
		const u = store.subscribe(rerender);
		return () => {
			u();
			cancelAnimationFrame(rafRef.current);
		};
	}, [store]);

	// By default territory is only shown while editing bases (map tool + base
	// submode) — mirrors the EnterBanner indicator gating. Hosts can opt into
	// `show: "always"`. Check mode first so base-mode gating skips the shape scan
	// in getBaseMap on every non-base-mode re-render.
	const inBaseMode = store.getActiveToolId() === MAP_TOOL_ID && tool.mode === "base";
	if (style.show === "base-mode" && !inBaseMode) return null;
	const base = getBaseMap(store);
	if (!base) return null;
	const tile = base.tile;

	// Territory is DERIVED from beacons + terrain paint (memoised in territory.ts).
	const territory: Territory = computeTerritory(store, tile, new Set(baseState.excludeTerrains));
	if (Object.keys(territory).length === 0) return null;

	if (!style.region.render && !style.label.render) return null; // headless: nothing to draw

	let drawn = drawnRef.current;
	if (
		!drawn ||
		drawn.territory !== territory ||
		drawn.bases !== base.bases ||
		drawn.tile !== tile ||
		drawn.regionRender !== style.region.render ||
		drawn.labelRender !== style.label.render
	) {
		drawn = drawTerritory(territory, base.bases, tile, style);
		drawnRef.current = drawn;
	}
	const { worldNodes, labels } = drawn;

	const vp = store.getViewport();

	return (
		<div
			style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: layerOverflow(vp) }}
		>
			{worldNodes.length > 0 ? (
				<svg width="100%" height="100%" style={{ display: "block", overflow: "visible" }}>
					<g transform={`translate(${vp.x} ${vp.y}) scale(${vp.zoom})`}>{worldNodes}</g>
				</svg>
			) : null}
			{labels.map(({ anchor: a, content }) => (
				<div
					key={a.baseId}
					style={{
						position: "absolute",
						left: a.x * vp.zoom + vp.x,
						top: a.y * vp.zoom + vp.y,
						transform: "translate(-50%,-50%)",
						pointerEvents: "none",
					}}
				>
					{content}
				</div>
			))}
		</div>
	);
}

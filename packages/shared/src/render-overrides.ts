// Render-only overrides: change how a shape LOOKS this frame without touching the
// store (no sync, no undo history). Same idea as the history plugin's time travel,
// which swaps the shapes the canvas draws. Used by animation: a plugin puts the
// in-between values here every frame, and every renderer (DOM, CSS 3D, GPU 3D)
// draws them because they all read the canvas's render list.
import type { ShapeData } from "./types/shape.js";

/**
 * What a plugin can change about one shape, for drawing only. Hit testing,
 * selection, snapping and connectors keep using the store's values.
 */
export interface ShapeRenderOverride {
	/** Values to draw with instead of the store's (x / y / width / height / rotation / style …). */
	patch?: Partial<Omit<ShapeData, "id" | "type">>;
	/** Don't draw the shape (or its descendants) this frame. */
	hidden?: boolean;
	/** Opacity applied on the shape's wrapper (works even where the shape's own render ignores `style.opacity`). 0…1. */
	opacity?: number;
	/** Scale applied on the shape's wrapper, around its centre (text doesn't re-wrap). */
	scale?: number;
}

/** The wrapper-level part of an override, carried on the shape the renderers receive. */
export interface ShapeRenderFx {
	opacity?: number;
	scale?: number;
}

/**
 * Key the canvas uses to hand {@link ShapeRenderFx} to the renderers on a drawn
 * shape. Only ever set on the render copy, never stored.
 */
export const SHAPE_RENDER_FX_KEY = "x-render-fx" as const;

/** Render-only overrides, by the plugin (source) that sets them. */
export interface RenderOverrideRegistry {
	/** Set `source`'s overrides (by shape id), replacing its previous ones. `null` clears them. */
	set(source: string, overrides: ReadonlyMap<string, ShapeRenderOverride> | null): void;
	/** All sources merged (see {@link mergeRenderOverride}). Same object until something changes. */
	get(): ReadonlyMap<string, ShapeRenderOverride>;
	subscribe(listener: () => void): () => void;
}

const EMPTY: ReadonlyMap<string, ShapeRenderOverride> = new Map();

/** Combine two overrides of the same shape: patches merge (b wins), hidden ORs, opacity/scale multiply. */
export function mergeRenderOverride(
	a: ShapeRenderOverride,
	b: ShapeRenderOverride,
): ShapeRenderOverride {
	const out: ShapeRenderOverride = {};
	if (a.patch || b.patch) out.patch = { ...a.patch, ...b.patch };
	if (a.hidden || b.hidden) out.hidden = true;
	if (a.opacity !== undefined || b.opacity !== undefined) {
		out.opacity = (a.opacity ?? 1) * (b.opacity ?? 1);
	}
	if (a.scale !== undefined || b.scale !== undefined) out.scale = (a.scale ?? 1) * (b.scale ?? 1);
	return out;
}

export function createRenderOverrideRegistry(): RenderOverrideRegistry {
	const bySource = new Map<string, ReadonlyMap<string, ShapeRenderOverride>>();
	const listeners = new Set<() => void>();
	let merged: ReadonlyMap<string, ShapeRenderOverride> = EMPTY;

	const rebuild = () => {
		if (bySource.size === 0) {
			merged = EMPTY;
			return;
		}
		if (bySource.size === 1) {
			merged = bySource.values().next().value ?? EMPTY;
			return;
		}
		const out = new Map<string, ShapeRenderOverride>();
		for (const overrides of bySource.values()) {
			for (const [id, o] of overrides) {
				const prev = out.get(id);
				out.set(id, prev ? mergeRenderOverride(prev, o) : o);
			}
		}
		merged = out;
	};

	return {
		set(source, overrides) {
			if (!overrides || overrides.size === 0) {
				if (!bySource.has(source)) return;
				bySource.delete(source);
			} else {
				bySource.set(source, overrides);
			}
			rebuild();
			for (const l of listeners) l();
		},
		get: () => merged,
		subscribe(listener) {
			listeners.add(listener);
			return () => {
				listeners.delete(listener);
			};
		},
	};
}

/** The wrapper effects the canvas attached to a drawn shape, if any. */
export function readShapeRenderFx(shape: ShapeData): ShapeRenderFx | undefined {
	const fx = shape[SHAPE_RENDER_FX_KEY];
	return fx && typeof fx === "object" ? (fx as ShapeRenderFx) : undefined;
}

/** CSS for a wrapper: `opacity` and a `scale(...)` to put after the wrapper's own transform. */
export function renderFxStyle(fx: ShapeRenderFx | undefined): {
	opacity?: number;
	scale?: string;
} {
	if (!fx) return {};
	const out: { opacity?: number; scale?: string } = {};
	if (fx.opacity !== undefined && fx.opacity < 1) out.opacity = Math.max(0, fx.opacity);
	if (fx.scale !== undefined && fx.scale !== 1 && Number.isFinite(fx.scale)) {
		out.scale = `scale(${Math.max(0, fx.scale)})`;
	}
	return out;
}

/**
 * Apply overrides to the render list (z-order kept). Overridden shapes become new
 * objects (so memoized renderers redraw only those); hidden ones — and their
 * descendants — are dropped. Returns `shapes` itself when there is nothing to do.
 */
export function applyRenderOverrides(
	shapes: readonly ShapeData[],
	overrides: ReadonlyMap<string, ShapeRenderOverride>,
): readonly ShapeData[] {
	if (overrides.size === 0) return shapes;
	let hiddenIds: Set<string> | null = null;
	for (const [id, o] of overrides) {
		if (!o.hidden) continue;
		hiddenIds ??= new Set();
		hiddenIds.add(id);
	}
	if (hiddenIds) {
		// Descendants of a hidden shape are hidden too (parents come before children
		// in most lists, but not always: resolve through parentId).
		const byId = new Map(shapes.map((s) => [s.id, s]));
		const memo = new Map<string, boolean>();
		const isHidden = (s: ShapeData, depth = 0): boolean => {
			if (hiddenIds?.has(s.id)) return true;
			if (typeof s.parentId !== "string" || depth > 64) return false;
			const cached = memo.get(s.id);
			if (cached !== undefined) return cached;
			const parent = byId.get(s.parentId);
			const result = parent ? isHidden(parent, depth + 1) : false;
			memo.set(s.id, result);
			return result;
		};
		const ids = hiddenIds;
		for (const s of shapes) if (!ids.has(s.id) && isHidden(s)) ids.add(s.id);
	}
	let changed = false;
	const out: ShapeData[] = [];
	for (const s of shapes) {
		if (hiddenIds?.has(s.id)) {
			changed = true;
			continue;
		}
		const o = overrides.get(s.id);
		if (!o || (!o.patch && o.opacity === undefined && o.scale === undefined)) {
			out.push(s);
			continue;
		}
		changed = true;
		const next: ShapeData = o.patch ? { ...s, ...o.patch, id: s.id, type: s.type } : { ...s };
		if (o.opacity !== undefined || o.scale !== undefined) {
			const fx: ShapeRenderFx = {};
			if (o.opacity !== undefined) fx.opacity = o.opacity;
			if (o.scale !== undefined) fx.scale = o.scale;
			next[SHAPE_RENDER_FX_KEY] = fx;
		}
		out.push(next);
	}
	return changed ? out : shapes;
}

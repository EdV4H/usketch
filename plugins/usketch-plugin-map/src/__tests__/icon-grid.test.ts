import type {
	BoardStore,
	CanvasPointerEvent,
	Command,
	CommandRegistry,
	ShapeData,
	ToolContext,
} from "@edv4h/usketch-shared";
import { describe, expect, it } from "vitest";
import { getBaseMap } from "../base/base-ops.js";
import { baseStateStore } from "../base/base-state.js";
import { renderIconAt } from "../icon-render.js";
import { createMapToolDefinition } from "../map-tool.js";
import { isTileMap, makeTileMap, type TileMapShapeData, tilemapBounds } from "../tilemap-shape.js";
import { toolStateStore } from "../tool-state.js";

const TILE = 40;

function makeCtx(initial: ShapeData[] = []) {
	// Copy-on-write like the real board store: every change gives a new map, which
	// memoised lookups (getBaseMap) key on.
	let shapes = new Map<string, ShapeData>(initial.map((s) => [s.id, s]));
	let last: Command | null = null;
	const store = {
		getShapes: () => shapes,
		getShapesSorted: () => [...shapes.values()],
		getShape: (id: string) => shapes.get(id),
		addShape: (s: ShapeData) => {
			shapes = new Map(shapes).set(s.id, s);
		},
		updateShape: (id: string, patch: Partial<ShapeData>) => {
			const s = shapes.get(id);
			if (s) shapes = new Map(shapes).set(id, { ...s, ...patch });
		},
		deleteShape: (id: string) => {
			shapes = new Map(shapes);
			shapes.delete(id);
		},
		setSelection: () => {},
		getViewport: () => ({ x: 0, y: 0, zoom: 1 }),
	} as unknown as BoardStore;
	const commands = {
		execute: (c: Command) => {
			last = c;
			c.execute();
		},
	} as unknown as CommandRegistry;
	const ctx = {
		store,
		commands,
		shapes: { get: () => undefined },
		events: { emit: () => {} },
	} as unknown as ToolContext;
	return { ctx, getLast: () => last };
}

const at = (x: number, y: number): CanvasPointerEvent =>
	({ worldPoint: { x, y } }) as unknown as CanvasPointerEvent;

const theTilemap = (store: BoardStore): TileMapShapeData | undefined =>
	[...store.getShapes().values()].find(isTileMap) as TileMapShapeData | undefined;

const tilemapWith = (icons: Record<string, string>, cells: Record<string, string> = {}) =>
	({ ...makeTileMap(TILE), id: "tm", cells, icons }) as unknown as ShapeData;

describe("map tool — icon grid (eraser)", () => {
	it("erases the icon first (priority), leaving terrain", () => {
		const { ctx } = makeCtx([tilemapWith({ "0,0": "town" }, { "0,0": "grass" })]);
		toolStateStore.set({ mode: "eraser" });
		const tool = createMapToolDefinition(TILE);
		tool.onPointerDown?.(ctx, at(20, 20));
		tool.onPointerUp?.(ctx, at(20, 20));
		const tm = theTilemap(ctx.store);
		expect(tm?.icons?.["0,0"]).toBeUndefined(); // icon gone
		expect(tm?.cells?.["0,0"]).toBe("grass"); // terrain kept
	});

	it("erases the terrain cell when there's no icon on it", () => {
		const { ctx } = makeCtx([tilemapWith({}, { "0,0": "grass" })]);
		toolStateStore.set({ mode: "eraser" });
		const tool = createMapToolDefinition(TILE);
		tool.onPointerDown?.(ctx, at(20, 20));
		tool.onPointerUp?.(ctx, at(20, 20));
		expect(theTilemap(ctx.store)?.cells?.["0,0"]).toBeUndefined();
	});
});

describe("tilemapBounds", () => {
	it("encloses both painted cells and placed icons", () => {
		const b = tilemapBounds({ "0,0": "grass" }, { "5,5": "town" }, TILE);
		expect(b).toEqual({ x: 0, y: 0, width: 6 * TILE, height: 6 * TILE });
	});

	it("is a zero box when both are empty", () => {
		expect(tilemapBounds({}, {}, TILE)).toEqual({ x: 0, y: 0, width: 0, height: 0 });
	});
});

describe("renderIconAt", () => {
	it("returns null for an unknown icon key", () => {
		expect(renderIconAt("no-such-icon", 0, 0, TILE)).toBeNull();
	});
	it("returns an element for a known icon key", () => {
		expect(renderIconAt("town", 1, 2, TILE)).not.toBeNull();
	});
});

describe("map tool — base mode (drop a base anywhere but excluded terrain)", () => {
	it("creates a base + beacon on any clicked cell (no pre-placed icon needed)", () => {
		baseStateStore.set({ activeBaseId: null, excludeTerrains: [] });
		const { ctx } = makeCtx([tilemapWith({})]); // no icons on the board at all
		toolStateStore.set({ mode: "base" });
		const tool = createMapToolDefinition(TILE);
		tool.onPointerDown?.(ctx, at(90, 90)); // cell 2,2 — bare terrain
		const bm = getBaseMap(ctx.store);
		expect(bm).toBeDefined();
		const beaconCells = Object.values(bm?.bases ?? {}).map((b) => b.beaconCell);
		expect(beaconCells).toContain("2,2");
	});

	it("does not drop a base on excluded terrain (painted water)", () => {
		baseStateStore.set({ activeBaseId: null, excludeTerrains: ["water"] });
		const { ctx } = makeCtx([tilemapWith({}, { "0,0": "water" })]);
		toolStateStore.set({ mode: "base" });
		const tool = createMapToolDefinition(TILE);
		tool.onPointerDown?.(ctx, at(20, 20)); // cell 0,0 — water, excluded
		expect(getBaseMap(ctx.store)).toBeUndefined(); // no base created on sea
	});
});

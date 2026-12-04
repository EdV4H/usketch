import type { BoardStore, Command, CommandRegistry, ShapeData } from "@edv4h/usketch-shared";
import { describe, expect, it } from "vitest";
import { type BaseInfo, makeBaseMap } from "../base/base-map-shape.js";
import {
	baseIdAtWorld,
	baseRegionAnchors,
	baseRegions,
	deleteBase,
	getBaseMap,
	setBaseIcon,
	setBaseRadius,
	setBeacon,
} from "../base/base-ops.js";
import type { Territory } from "../base/territory.js";

describe("baseIdAtWorld", () => {
	const territory: Territory = { "0,0": "red", "1,0": "blue" };
	it("maps a world point to the owning base", () => {
		expect(baseIdAtWorld(territory, 10, 10, 40)).toBe("red"); // cell 0,0
		expect(baseIdAtWorld(territory, 50, 10, 40)).toBe("blue"); // cell 1,0
	});
	it("returns null for unowned cells", () => {
		expect(baseIdAtWorld(territory, 200, 200, 40)).toBeNull();
	});
});

describe("baseRegionAnchors", () => {
	const bases: Record<string, BaseInfo> = {
		red: { name: "Red", color: "#EF5350", radius: 5 },
		blue: { name: "Blue", color: "#4A7FB8", radius: 5 },
	};
	it("gives one centred anchor per base that owns cells", () => {
		const territory: Territory = { "0,0": "red", "2,0": "red", "10,10": "blue" };
		const anchors = baseRegionAnchors(territory, bases, 40);
		const red = anchors.find((a) => a.baseId === "red");
		expect(red?.count).toBe(2);
		// bbox cols 0..2 → centre = (0+2+1)/2 * 40 = 60
		expect(red?.x).toBe(60);
		expect(red?.name).toBe("Red");
		expect(anchors.find((a) => a.baseId === "blue")?.count).toBe(1);
	});
	it("skips bases with no owned cells and unknown base ids", () => {
		const territory: Territory = { "0,0": "ghost" }; // base not in registry
		expect(baseRegionAnchors(territory, bases, 40)).toEqual([]);
	});
});

describe("baseRegions", () => {
	const bases: Record<string, BaseInfo> = {
		red: { name: "Red", color: "#EF5350", radius: 5, beaconCell: "0,0" },
		blue: { name: "Blue", color: "#4A7FB8", radius: 3 },
	};
	it("groups territory into one region per base with full geometry", () => {
		const territory: Territory = { "0,0": "red", "1,0": "red", "5,5": "blue" };
		const regions = baseRegions(territory, bases, 40);
		const red = regions.find((r) => r.baseId === "red");
		expect(red?.count).toBe(2);
		expect(red?.cells.slice().sort()).toEqual(["0,0", "1,0"]);
		expect(red?.bounds).toEqual({ x: 0, y: 0, width: 80, height: 40 });
		expect(red?.anchor).toEqual({ x: 40, y: 20 }); // bbox centre: cells 0..1 → x=40
		expect(red?.beaconCell).toBe("0,0");
		expect(red?.radius).toBe(5);
		expect(red?.outline.length).toBeGreaterThan(0); // has exposed border edges
		const blue = regions.find((r) => r.baseId === "blue");
		expect(blue?.count).toBe(1);
		expect(blue?.beaconCell).toBeUndefined();
	});
	it("skips base ids not in the registry", () => {
		expect(baseRegions({ "0,0": "ghost" }, bases, 40)).toEqual([]);
	});
});

type Bases = Record<
	string,
	{ name: string; color: string; radius: number; beaconCell?: string; icon?: string }
>;

function harness(bases: Bases) {
	const shapes = new Map<string, ShapeData>();
	shapes.set("bm", {
		id: "bm",
		type: "base-map",
		tile: 40,
		bases,
	} as unknown as ShapeData);
	let last: Command | null = null;
	const store = {
		getShapes: () => shapes,
		getShape: (id: string) => shapes.get(id),
		updateShape: (id: string, patch: Partial<ShapeData>) => {
			const s = shapes.get(id);
			if (s) shapes.set(id, { ...s, ...patch });
		},
	} as unknown as BoardStore;
	const commands = {
		execute: (c: Command) => {
			last = c;
			c.execute();
		},
	} as unknown as CommandRegistry;
	return { shapes, store, commands, getLast: () => last };
}
const basesOf = (h: ReturnType<typeof harness>) => (h.shapes.get("bm") as { bases: Bases }).bases;

describe("setBeacon", () => {
	it("sets the base's beacon cell; undo restores", () => {
		const h = harness({ b1: { name: "B1", color: "#f00", radius: 5 } });
		setBeacon({ store: h.store, commands: h.commands, tile: 40 }, "3,2", "b1");
		expect(basesOf(h).b1.beaconCell).toBe("3,2");
		h.getLast()?.undo();
		expect(basesOf(h).b1.beaconCell).toBeUndefined();
	});

	it("enforces 1:1 — moving a cell to another base detaches the first", () => {
		const h = harness({
			b1: { name: "B1", color: "#f00", radius: 5, beaconCell: "3,2" },
			b2: { name: "B2", color: "#00f", radius: 5 },
		});
		setBeacon({ store: h.store, commands: h.commands, tile: 40 }, "3,2", "b2");
		expect(basesOf(h).b2.beaconCell).toBe("3,2");
		expect(basesOf(h).b1.beaconCell).toBeUndefined(); // detached from the same cell
	});

	it("is a no-op when the cell is already this base's beacon", () => {
		const h = harness({ b1: { name: "B1", color: "#f00", radius: 5, beaconCell: "1,1" } });
		setBeacon({ store: h.store, commands: h.commands, tile: 40 }, "1,1", "b1");
		expect(h.getLast()).toBeNull();
	});
});

describe("deleteBase", () => {
	it("removes the base; undo restores", () => {
		const h = harness({
			b1: { name: "B1", color: "#f00", radius: 5, beaconCell: "0,0" },
			b2: { name: "B2", color: "#00f", radius: 5 },
		});
		deleteBase({ store: h.store, commands: h.commands, tile: 40 }, "b1");
		expect(Object.keys(basesOf(h))).toEqual(["b2"]);

		h.getLast()?.undo();
		expect(Object.keys(basesOf(h)).sort()).toEqual(["b1", "b2"]);
	});

	it("is a no-op when the base does not exist", () => {
		const h = harness({
			b1: { name: "B1", color: "#f00", radius: 5 },
			b2: { name: "B2", color: "#00f", radius: 5 },
		});
		deleteBase({ store: h.store, commands: h.commands, tile: 40 }, "ghost");
		expect(h.getLast()).toBeNull();
		expect(Object.keys(basesOf(h)).sort()).toEqual(["b1", "b2"]);
	});
});

describe("setBaseRadius", () => {
	const deps = (h: ReturnType<typeof harness>) => ({
		store: h.store,
		commands: h.commands,
		tile: 40,
	});
	it("rounds, clamps to >= 1, and undo restores", () => {
		const h = harness({ b1: { name: "B1", color: "#f00", radius: 5 } });
		setBaseRadius(deps(h), "b1", 8.6);
		expect(basesOf(h).b1.radius).toBe(9); // rounded
		h.getLast()?.undo();
		expect(basesOf(h).b1.radius).toBe(5);
		setBaseRadius(deps(h), "b1", -3);
		expect(basesOf(h).b1.radius).toBe(1); // clamped to >= 1
	});
	it("ignores non-finite input (no NaN corruption)", () => {
		const h = harness({ b1: { name: "B1", color: "#f00", radius: 5 } });
		setBaseRadius(deps(h), "b1", Number.NaN);
		expect(h.getLast()).toBeNull();
		expect(basesOf(h).b1.radius).toBe(5);
	});
	it("is a no-op when the (rounded) radius is unchanged", () => {
		const h = harness({ b1: { name: "B1", color: "#f00", radius: 5 } });
		setBaseRadius(deps(h), "b1", 5.2); // rounds to 5 = current
		expect(h.getLast()).toBeNull();
	});
});

describe("setBaseIcon", () => {
	const deps = (h: ReturnType<typeof harness>) => ({
		store: h.store,
		commands: h.commands,
		tile: 40,
	});
	it("sets an override; undo restores (clears back to the derived tier)", () => {
		const h = harness({ b1: { name: "B1", color: "#f00", radius: 5 } });
		setBaseIcon(deps(h), "b1", "port");
		expect(basesOf(h).b1.icon).toBe("port");
		h.getLast()?.undo();
		expect(basesOf(h).b1.icon).toBeUndefined();
	});
	it("null clears an existing override", () => {
		const h = harness({ b1: { name: "B1", color: "#f00", radius: 5, icon: "port" } });
		setBaseIcon(deps(h), "b1", null);
		expect(basesOf(h).b1.icon).toBeUndefined();
	});
	it("is a no-op when the override is unchanged", () => {
		const h = harness({ b1: { name: "B1", color: "#f00", radius: 5, icon: "port" } });
		setBaseIcon(deps(h), "b1", "port");
		expect(h.getLast()).toBeNull();
	});
});

describe("getBaseMap", () => {
	/** A shapes map that counts how often it is iterated (= scanned). */
	class CountingMap extends Map<string, ShapeData> {
		scans = 0;
		override [Symbol.iterator]() {
			this.scans++;
			return super[Symbol.iterator]();
		}
	}
	const rect = (id: string) =>
		({ id, type: "rectangle", x: 0, y: 0, width: 1, height: 1 }) as ShapeData;

	it("scans once per shapes map and again when the board changes", () => {
		let shapes = new CountingMap([["r1", rect("r1")]]);
		const store = { getShapes: () => shapes } as unknown as BoardStore;
		// Pan / hover / selection keep the same map → one scan, then the cached answer.
		expect(getBaseMap(store)).toBeUndefined();
		expect(getBaseMap(store)).toBeUndefined();
		expect(shapes.scans).toBe(1);

		// The store copies the map on every shape change, so a new map is scanned again.
		const bm = makeBaseMap(40);
		shapes = new CountingMap([...shapes, [bm.id, bm]]);
		expect(getBaseMap(store)).toBe(bm);
		const next = { ...bm, bases: { b1: { name: "B1", color: "#f00", radius: 5 } } };
		shapes = new CountingMap([...shapes, [bm.id, next]]);
		expect(getBaseMap(store)).toBe(next);
		expect(getBaseMap(store)).toBe(next);
		expect(shapes.scans).toBe(1);
	});
});

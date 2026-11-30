import type { CanvasPointerEvent, Command, ToolContext } from "@edv4h/usketch-shared";
import { createBoardStore } from "@edv4h/usketch-store";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { parseFreedrawConfig } from "../config.js";
import { createDrawController } from "../draw-tool.js";
import { createFreedrawSettingsStore } from "../settings-store.js";
import {
	findStrokeCrossings,
	mergeCrossings,
	pointAt,
	polylineCrossings,
	strokeJoinModes,
	trimOvershoots,
} from "../stroke-crossings.js";
import type { FreedrawShapeData, StrokePoint } from "../types.js";
import { createPointerStore } from "../ui/cursor-overlay.js";

const line = (id: string, points: StrokePoint[], pen = "ballpoint"): FreedrawShapeData => {
	const xs = points.map((p) => p.x);
	const ys = points.map((p) => p.y);
	return {
		id,
		type: "freedraw",
		x: Math.min(...xs) - 2,
		y: Math.min(...ys) - 2,
		width: Math.max(...xs) - Math.min(...xs) + 4,
		height: Math.max(...ys) - Math.min(...ys) + 4,
		style: { stroke: "#000", strokeWidth: 4, fill: "none", opacity: 1 },
		points,
		pen,
	} as FreedrawShapeData;
};

// 横に 0..100 の線（y = 50）。
const horizontal = line("h", [
	{ x: 0, y: 50 },
	{ x: 100, y: 50 },
]);

describe("polylineCrossings", () => {
	it("交わる位置を、両方の線の上の位置（線分の番号 + 割合）で返す", () => {
		const r = polylineCrossings(
			[
				{ x: 50, y: 0 },
				{ x: 50, y: 100 },
			],
			horizontal.points,
		);
		expect(r).toEqual([{ a: 0.5, b: 0.5 }]);
	});

	it("何度も交われば全部、a の順に", () => {
		// ジグザグ: y=0 → 100 → 0 → 100 で、y=50 を 3 回横切る。
		const zig = [
			{ x: 10, y: 0 },
			{ x: 30, y: 100 },
			{ x: 50, y: 0 },
			{ x: 70, y: 100 },
		];
		const r = polylineCrossings(zig, horizontal.points);
		expect(r.map((c) => c.a)).toEqual([0.5, 1.5, 2.5]);
		expect(r.map((c) => c.b)).toEqual([0.2, 0.4, 0.6]);
	});

	it("頂点の上で交わっても 1 回だけ数える", () => {
		const r = polylineCrossings(
			[
				{ x: 50, y: 0 },
				{ x: 50, y: 50 },
				{ x: 50, y: 100 },
			],
			horizontal.points,
		);
		expect(r).toEqual([{ a: 1, b: 0.5 }]);
	});

	it("平行に重なっている区間や、離れた線は交点にしない", () => {
		expect(
			polylineCrossings(
				[
					{ x: 20, y: 50 },
					{ x: 80, y: 50 },
				],
				horizontal.points,
			),
		).toEqual([]);
		expect(
			polylineCrossings(
				[
					{ x: 50, y: 60 },
					{ x: 50, y: 100 },
				],
				horizontal.points,
			),
		).toEqual([]);
	});
});

describe("findStrokeCrossings", () => {
	const vertical: StrokePoint[] = [
		{ x: 50, y: 0 },
		{ x: 50, y: 100 },
	];

	it("新しい線と相手の線の両方の交点を返す", () => {
		expect(findStrokeCrossings("v", vertical, [horizontal])).toEqual({
			crossings: [{ at: 0.5, with: "h" }],
			crossed: [{ id: "h", crossings: [{ at: 0.5, with: "v" }] }],
		});
	});

	it("つないだ端の上の交点は数えない", () => {
		const fromLine: StrokePoint[] = [
			{ x: 50, y: 50 },
			{ x: 50, y: 100 },
		];
		expect(findStrokeCrossings("v", fromLine, [horizontal]).crossings).toHaveLength(1);
		expect(findStrokeCrossings("v", fromLine, [horizontal], { start: true })).toEqual({
			crossings: [],
			crossed: [],
		});
	});

	it("自分自身や 1 点の線とは交わらない", () => {
		expect(findStrokeCrossings("h", horizontal.points, [horizontal]).crossings).toEqual([]);
		expect(findStrokeCrossings("v", [{ x: 50, y: 50 }], [horizontal]).crossings).toEqual([]);
	});
});

describe("pointAt / mergeCrossings", () => {
	it("位置から座標を出す（範囲の外は端）", () => {
		const pts = [
			{ x: 0, y: 0 },
			{ x: 10, y: 0 },
			{ x: 10, y: 20 },
		];
		expect(pointAt(pts, 0.5)).toEqual({ x: 5, y: 0 });
		expect(pointAt(pts, 1.25)).toEqual({ x: 10, y: 5 });
		expect(pointAt(pts, 2)).toEqual({ x: 10, y: 20 });
		expect(pointAt(pts, -1)).toEqual({ x: 0, y: 0 });
	});

	it("同じ相手・同じ位置は二重にせず、at の順に並べる", () => {
		expect(
			mergeCrossings(
				[{ at: 2, with: "a" }],
				[
					{ at: 2, with: "a" },
					{ at: 1, with: "b" },
				],
			),
		).toEqual([
			{ at: 1, with: "b" },
			{ at: 2, with: "a" },
		]);
	});
});

describe("strokeJoinModes", () => {
	it("押していなければ設定のまま", () => {
		expect(strokeJoinModes({ endpointSnap: true, crossingJoin: "off" }, false)).toEqual({
			ends: true,
			crossings: "off",
		});
		expect(strokeJoinModes({ endpointSnap: false, crossingJoin: "group" }, false)).toEqual({
			ends: false,
			crossings: "group",
		});
	});
	it("Ctrl / ⌘: どちらかが有効なら何もつながず、どちらも無効なら端だけ", () => {
		expect(strokeJoinModes({ endpointSnap: true, crossingJoin: "record" }, true)).toEqual({
			ends: false,
			crossings: "off",
		});
		expect(strokeJoinModes({ endpointSnap: false, crossingJoin: "trim" }, true)).toEqual({
			ends: false,
			crossings: "off",
		});
		expect(strokeJoinModes({ endpointSnap: false, crossingJoin: "off" }, true)).toEqual({
			ends: true,
			crossings: "off",
		});
	});
});

describe("trimOvershoots", () => {
	// 縦の線 x=50、y=40→100（y=50 の横線を 10 越えて始まる）。
	const pts: StrokePoint[] = [
		{ x: 50, y: 40 },
		{ x: 50, y: 100 },
	];
	const at = (a: number) => [{ at: a, with: "h" }];

	it("短いはみ出しを切って交点で止め、joins に入れる", () => {
		const r = trimOvershoots(pts, at(1 / 6), 20);
		expect(r.joins).toEqual({ start: true });
		expect(r.points[0]).toMatchObject({ x: 50, y: 50 });
		expect(r.points.at(-1)).toMatchObject({ x: 50, y: 100 });
	});

	it("はみ出しが長ければ切らない", () => {
		expect(trimOvershoots(pts, at(1 / 6), 5)).toEqual({ points: pts });
	});

	it("両端とも切れる。もうつないだ端はそのまま", () => {
		// x=0→100 の線を、x=10 と x=90 の縦線が横切る。
		const across: StrokePoint[] = [
			{ x: 0, y: 0 },
			{ x: 100, y: 0 },
		];
		const r = trimOvershoots(
			across,
			[
				{ at: 0.1, with: "a" },
				{ at: 0.9, with: "b" },
			],
			15,
		);
		expect(r.joins).toEqual({ start: true, end: true });
		expect(r.points.map((p) => p.x)).toEqual([10, 90]);
		const kept = trimOvershoots(across, [{ at: 0.1, with: "a" }], 15, { start: true });
		expect(kept).toEqual({ points: across, joins: { start: true } });
	});
});

describe("描いた線の途中の交わりを残す（crossingJoin）", () => {
	beforeEach(() => {
		vi.stubGlobal("requestAnimationFrame", (cb: () => void) => {
			cb();
			return 1;
		});
		vi.stubGlobal("cancelAnimationFrame", () => {});
	});

	const setup = (
		cfg: { endpointSnap?: boolean; crossingJoin?: "off" | "record" | "trim" | "group" },
		others: FreedrawShapeData[],
		groups = true,
	) => {
		const store = createBoardStore();
		for (const o of others) store.addShape(o);
		const done: Command[] = [];
		const toolCtx = {
			store,
			shapes: { get: (t: string) => (t === "group" && groups ? {} : undefined) },
			commands: {
				execute: (c: Command) => {
					c.execute();
					done.push(c);
				},
			},
		} as unknown as ToolContext;
		const settings = createFreedrawSettingsStore(
			parseFreedrawConfig({ persistSettings: false, ...cfg }),
		);
		const draw = createDrawController(settings, createPointerStore());
		const ev = (x: number, y: number, mod = false) =>
			({
				button: 0,
				worldPoint: { x, y },
				screenPoint: { x, y },
				ctrlKey: mod,
				metaKey: false,
			}) as unknown as CanvasPointerEvent;
		const drawLine = (pts: [number, number][], mod = false) => {
			const [first, ...rest] = pts;
			draw.onPointerDown(toolCtx, ev(...first));
			for (const p of rest) draw.onPointerMove(toolCtx, ev(...p));
			const last = pts[pts.length - 1];
			draw.onPointerUp(toolCtx, ev(last[0], last[1], mod));
			const id = [...store.getShapes().keys()].find((k) => !others.some((o) => o.id === k));
			return store.getShape(id ?? "") as FreedrawShapeData;
		};
		const get = (id: string) => store.getShape(id) as FreedrawShapeData;
		return { drawLine, get, done, settings, store };
	};

	it("有効なら、描いた線と交わった相手の線の両方に交点を残す", () => {
		const { drawLine, get } = setup({ crossingJoin: "record" }, [horizontal]);
		const saved = drawLine([
			[50, 0],
			[50, 100],
		]);
		expect(saved.crossings).toEqual([{ at: 0.5, with: "h" }]);
		expect(get("h").crossings).toEqual([{ at: 0.5, with: saved.id }]);
		expect(saved.joins).toBeUndefined();
	});

	it("undo で、相手の線の交点も一緒に消える", () => {
		const { drawLine, get, done } = setup({ crossingJoin: "record" }, [horizontal]);
		const saved = drawLine([
			[50, 0],
			[50, 100],
		]);
		done[0].undo();
		expect(get(saved.id)).toBeUndefined();
		expect(get("h").crossings).toBeUndefined();
		done[0].execute();
		expect(get("h").crossings).toEqual([{ at: 0.5, with: saved.id }]);
	});

	it("端もつなぐときは、つないだ端の上を交点にしない", () => {
		const { drawLine } = setup({ crossingJoin: "record", endpointSnap: true }, [horizontal]);
		const saved = drawLine([
			[50, 56],
			[50, 100],
		]);
		expect(saved.joins).toEqual({ start: true });
		expect(saved.crossings).toBeUndefined();
	});

	it("別のペンの線、無効のとき、Ctrl / ⌘ を押して離した線は残さない", () => {
		const cross: [number, number][] = [
			[50, 0],
			[50, 100],
		];
		expect(
			setup({ crossingJoin: "record" }, [{ ...horizontal, pen: "highlighter" }]).drawLine(cross)
				.crossings,
		).toBeUndefined();
		expect(setup({}, [horizontal]).drawLine(cross).crossings).toBeUndefined();
		const s = setup({ crossingJoin: "record" }, [horizontal]);
		expect(s.drawLine(cross, true).crossings).toBeUndefined();
		expect(s.get("h").crossings).toBeUndefined();
	});

	it("設定ストアで切り替えられる", () => {
		const s = setup({}, [horizontal]);
		s.settings.update({ crossingJoin: "record" });
		expect(
			s.drawLine([
				[50, 0],
				[50, 100],
			]).crossings,
		).toHaveLength(1);
	});

	it("trim: 横線を少し越えて描き始めた線は、交点から始まり端がつながる", () => {
		const { drawLine } = setup({ crossingJoin: "trim" }, [horizontal]);
		const saved = drawLine([
			[50, 42],
			[50, 70],
			[50, 100],
		]);
		expect(saved.points[0]).toMatchObject({ x: 50, y: 50 });
		expect(saved.joins).toEqual({ start: true });
		expect(saved.crossings).toBeUndefined();
	});

	it("group: 交わった線と新しいグループにまとまり、undo で戻る", () => {
		const { drawLine, get, done, store } = setup({ crossingJoin: "group" }, [horizontal]);
		const saved = drawLine([
			[50, 0],
			[50, 100],
		]);
		const gid = get(saved.id).parentId;
		expect(gid).toBeTruthy();
		const group = store.getShape(gid ?? "");
		expect(group?.type).toBe("group");
		expect(get("h").parentId).toBe(gid);
		expect(group?.x).toBe(-2);
		expect(group?.y).toBeLessThan(0);
		done[0].undo();
		expect(store.getShape(gid ?? "")).toBeUndefined();
		expect(get("h").parentId).toBeUndefined();
		done[0].execute();
		expect(get("h").parentId).toBe(gid);
		expect(get(saved.id).parentId).toBe(gid);
	});

	it("group: 別々のグループの線をまたいだら 1 つにまとめる", () => {
		const vertical = line("v", [
			{ x: 50, y: 0 },
			{ x: 50, y: 100 },
		]);
		const g1 = {
			id: "g1",
			type: "group",
			x: 0,
			y: 0,
			width: 1,
			height: 1,
			style: horizontal.style,
		};
		const g2 = { ...g1, id: "g2" };
		const { drawLine, get, done, store } = setup({ crossingJoin: "group" }, [
			g1 as FreedrawShapeData,
			g2 as FreedrawShapeData,
			{ ...horizontal, parentId: "g1" },
			{ ...vertical, parentId: "g2" },
		]);
		// 斜めに両方を横切る線。
		const saved = drawLine([
			[0, 20],
			[100, 80],
		]);
		expect(get(saved.id).parentId).toBe("g1");
		expect(get("v").parentId).toBe("g1");
		expect(store.getShape("g2")).toBeUndefined();
		done[0].undo();
		expect(store.getShape("g2")).toBeDefined();
		expect(get("v").parentId).toBe("g2");
	});

	it("group: 端が相手の線に乗っているだけでもまとめる。グループが無ければ何もしない", () => {
		const s = setup({ crossingJoin: "group" }, [horizontal]);
		const saved = s.drawLine([
			[50, 52],
			[50, 100],
		]);
		expect(s.get(saved.id).parentId).toBeTruthy();
		const none = setup({ crossingJoin: "group" }, [horizontal], false).drawLine([
			[50, 0],
			[50, 100],
		]);
		expect(none.parentId).toBeUndefined();
	});
});

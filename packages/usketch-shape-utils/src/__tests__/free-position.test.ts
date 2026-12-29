import type { BoundingBox } from "@edv4h/usketch-shared";
import { describe, expect, it } from "vitest";
import { findFreePosition, overlapsAny } from "../free-position.js";

const box = (x: number, y: number, w = 100, h = 80): BoundingBox => ({ x, y, width: w, height: h });

describe("overlapsAny", () => {
	it("重なり/非重なりを判定（境界接触は非重なり）", () => {
		expect(overlapsAny(box(0, 0), [box(50, 0)])).toBe(true);
		expect(overlapsAny(box(0, 0), [box(100, 0)])).toBe(false); // 接触のみ
		expect(overlapsAny(box(0, 0), [box(500, 500)])).toBe(false);
		expect(overlapsAny(box(0, 0), [])).toBe(false);
	});
});

describe("findFreePosition", () => {
	it("空きならそのまま（occupied 空）", () => {
		const d = box(10, 20);
		expect(findFreePosition({ desired: d, occupied: [] })).toEqual(d);
	});

	it("desired が空いていればそのまま", () => {
		const d = box(0, 0);
		expect(findFreePosition({ desired: d, occupied: [box(500, 500)] })).toEqual(d);
	});

	it("ring: 塞がれていたら重ならない位置を返す", () => {
		const d = box(0, 0, 100, 80);
		const occupied = [box(0, 0)]; // desired と完全重なり
		const r = findFreePosition({ desired: d, occupied, strategy: "ring", step: 20 });
		expect(r.width).toBe(100);
		expect(r.height).toBe(80);
		expect(overlapsAny(r, occupied)).toBe(false);
	});

	it("push: 重なりを解消し、最小軸方向へ押し出す", () => {
		// occupied(0,0,100,80) と x に 20・y に 80 重なる → 最小軸 x へ押し出す。
		const d = box(80, 0, 100, 80);
		const occupied = [box(0, 0, 100, 80)];
		const r = findFreePosition({ desired: d, occupied, strategy: "push" });
		expect(overlapsAny(r, occupied)).toBe(false);
		// y は不変、x のみ移動
		expect(r.y).toBe(0);
		expect(r.x).toBeGreaterThanOrEqual(100);
	});

	it("push: 複数の重なりも反復で解消", () => {
		const d = box(0, 0, 100, 80);
		const occupied = [box(0, 0, 100, 80), box(60, 0, 100, 80)];
		const r = findFreePosition({ desired: d, occupied, strategy: "push" });
		expect(overlapsAny(r, occupied)).toBe(false);
	});

	it("ring: 近い空きを優先（すぐ右が空いていれば遠くへ飛ばない）", () => {
		// desired(0,0) は occupied と重なるが、右(120,0)は空き → だいたい右側へ
		const d = box(0, 0, 100, 80);
		const occupied = [box(0, 0, 100, 80)];
		const r = findFreePosition({
			desired: d,
			occupied,
			strategy: "ring",
			step: 20,
			maxDistance: 600,
		});
		const dist = Math.hypot(r.x, r.y);
		expect(dist).toBeLessThan(300); // 近傍に収まる
	});

	it("direction: right は常に右へずらす（y は不変）", () => {
		const occupied = [box(0, 0, 100, 80)];
		const r = findFreePosition({ desired: box(10, 0), occupied, direction: "right", step: 20 });
		expect(r.y).toBe(0);
		expect(r.x).toBeGreaterThanOrEqual(100);
		expect(overlapsAny(r, occupied)).toBe(false);
	});

	it("direction: up / left / down も軸固定で空きを返す", () => {
		const occupied = [box(0, 0, 100, 80)];
		const up = findFreePosition({ desired: box(0, 0), occupied, direction: "up", step: 10 });
		expect(up.x).toBe(0);
		expect(up.y).toBeLessThanOrEqual(-80);
		const left = findFreePosition({ desired: box(0, 0), occupied, direction: "left", step: 10 });
		expect(left.y).toBe(0);
		expect(left.x).toBeLessThanOrEqual(-100);
		const down = findFreePosition({ desired: box(0, 0), occupied, direction: "down", step: 10 });
		expect(down.y).toBeGreaterThanOrEqual(80);
	});

	it("gap: 結果は既存矩形から gap 以上離れる", () => {
		const occupied = [box(0, 0, 100, 80)];
		for (const strategy of ["ring", "push"] as const) {
			const r = findFreePosition({ desired: box(10, 10), occupied, strategy, gap: 30 });
			const inflated = [{ x: -30, y: -30, width: 160, height: 140 }];
			expect(overlapsAny(r, inflated)).toBe(false);
		}
	});

	it("gap: desired が接触していなくても gap 内なら移動する", () => {
		const occupied = [box(0, 0, 100, 80)];
		const d = box(110, 0); // 10px 離れているだけ
		expect(findFreePosition({ desired: d, occupied })).toEqual(d);
		const r = findFreePosition({ desired: d, occupied, gap: 40, direction: "right" });
		expect(r.x).toBeGreaterThanOrEqual(140);
	});

	it("ring: maxDistance より遠い矩形は結果を変えず、近い矩形はすべて避ける", () => {
		const cluster: BoundingBox[] = [];
		for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) cluster.push(box(c * 110, r * 90));
		const far = Array.from({ length: 300 }, (_, i) => box(5000 + (i % 20) * 120, (i / 20) * 100));
		const d = box(260, 200);
		const alone = findFreePosition({ desired: d, occupied: cluster, maxDistance: 1000 });
		const crowded = findFreePosition({
			desired: d,
			occupied: [...far, ...cluster, ...far],
			maxDistance: 1000,
		});
		expect(crowded).toEqual(alone);
		expect(alone).not.toEqual(d);
		expect(overlapsAny(alone, cluster)).toBe(false);
	});

	it("ring: 上限まで空きが無ければ desired のまま", () => {
		const occupied: BoundingBox[] = [];
		for (let r = -10; r <= 10; r++)
			for (let c = -10; c <= 10; c++) occupied.push(box(c * 105, r * 85));
		const d = box(10, 10);
		expect(findFreePosition({ desired: d, occupied, maxDistance: 600 })).toEqual(d);
	});
});

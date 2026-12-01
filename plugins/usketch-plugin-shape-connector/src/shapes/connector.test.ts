import { describe, expect, it } from "vitest";
import {
	arrowSizeFor,
	createDefaultConnector,
	lineDashProps,
	renderConnector,
} from "./connector.js";

describe("arrowSizeFor", () => {
	it("既定の線幅(2)では従来サイズ(10)を維持する", () => {
		expect(arrowSizeFor(2)).toBe(10);
	});

	it("細い線でも下限 10 を下回らない", () => {
		expect(arrowSizeFor(1)).toBe(10);
		expect(arrowSizeFor(0.5)).toBe(10);
	});

	it("太い線では頭が線幅に比例して大きくなる", () => {
		expect(arrowSizeFor(4)).toBe(20);
		expect(arrowSizeFor(6)).toBe(30);
	});

	it("不正値(0/NaN/負)は既定幅(2)扱いで 10 にフォールバックする", () => {
		expect(arrowSizeFor(0)).toBe(10);
		expect(arrowSizeFor(Number.NaN)).toBe(10);
		expect(arrowSizeFor(-4)).toBe(10);
	});
});

describe("lineDashProps", () => {
	it("実線・未設定・未知の値は破線指定を持たない", () => {
		expect(lineDashProps("solid", 2)).toEqual({});
		expect(lineDashProps(undefined, 2)).toEqual({});
		expect(lineDashProps("bogus" as never, 2)).toEqual({});
	});

	it("破線は線幅に比例する", () => {
		expect(lineDashProps("dashed", 2).strokeDasharray).toBe("8 6");
		expect(lineDashProps("dashed", 4).strokeDasharray).toBe("16 12");
	});

	it("点線は長さ 0 の dash を丸い線端で描く", () => {
		expect(lineDashProps("dotted", 2)).toEqual({ strokeDasharray: "0 5", strokeLinecap: "round" });
	});

	it("不正な線幅は既定幅(2)扱い", () => {
		expect(lineDashProps("dashed", 0).strokeDasharray).toBe("8 6");
		expect(lineDashProps("dashed", Number.NaN).strokeDasharray).toBe("8 6");
	});
});

describe("renderConnector lineStyle", () => {
	const make = (lineStyle: "solid" | "dashed" | "dotted" | undefined, pathType: string) => ({
		...createDefaultConnector({ id: "c", x: 0, y: 0 }),
		pathType: pathType as never,
		lineStyle,
	});
	type El = { key: string | null; props: Record<string, unknown> };
	const children = (data: ReturnType<typeof make>) =>
		(renderConnector(data) as unknown as { props: { children: El[] } }).props.children;

	it.each(["straight", "elbow", "curve"])(
		"%s: 破線は線にだけ付き、矢じりには付かない",
		(pathType) => {
			const els = children(make("dashed", pathType));
			const line = els.find((e) => e.key === "line");
			expect(line?.props.strokeDasharray).toBe("8 6");
			const arrow = els.find((e) => e.key === "arrow-fwd");
			expect(arrow).toBeDefined();
			expect(JSON.stringify(arrow?.props)).not.toContain("strokeDasharray");
		},
	);

	it("実線・未設定では strokeDasharray を付けない", () => {
		for (const style of [undefined, "solid" as const]) {
			const line = children(make(style, "straight")).find((e) => e.key === "line");
			expect(line?.props.strokeDasharray).toBeUndefined();
		}
	});
});

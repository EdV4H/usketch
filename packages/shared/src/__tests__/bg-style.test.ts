import { describe, expect, it } from "vitest";
import { bgStylePatchTargets, isBgColor, mergeBgStyle, resolveBgStyle } from "../utils/bg-style.js";

const defaults = { color: "#e0e0e0", opacity: 0.5 };

describe("isBgColor", () => {
	it("accepts hex and rgb()/rgba()", () => {
		for (const c of ["#fff", "#ffffff", "#ffffff80", "rgb(1, 2, 3)", "rgba(1, 2, 3, 0.5)"]) {
			expect(isBgColor(c)).toBe(true);
		}
	});

	it("rejects anything else", () => {
		for (const c of ["whte", "url(#foo)", "inherit", "#zzz", "", 3, undefined]) {
			expect(isBgColor(c)).toBe(false);
		}
	});
});

describe("resolveBgStyle", () => {
	it("keeps valid fields", () => {
		expect(resolveBgStyle({ color: "#fff", opacity: 0.2 }, defaults)).toEqual({
			color: "#fff",
			opacity: 0.2,
		});
	});

	it("falls back for missing or invalid fields", () => {
		expect(resolveBgStyle(undefined, defaults)).toEqual(defaults);
		expect(resolveBgStyle({}, defaults)).toEqual(defaults);
		expect(resolveBgStyle({ color: "whte", opacity: Number.NaN }, defaults)).toEqual(defaults);
	});

	it("clamps opacity into 0–1", () => {
		expect(resolveBgStyle({ opacity: 2 }, defaults).opacity).toBe(1);
		expect(resolveBgStyle({ opacity: -1 }, defaults).opacity).toBe(0);
	});
});

describe("mergeBgStyle", () => {
	const current = { color: "#ffffff", opacity: 0.8 };

	it("a partial patch keeps the other field", () => {
		expect(mergeBgStyle(current, { opacity: 0.3 }, defaults)).toEqual({
			color: "#ffffff",
			opacity: 0.3,
		});
		expect(mergeBgStyle(current, { color: "#000" }, defaults)).toEqual({
			color: "#000",
			opacity: 0.8,
		});
	});

	it("null puts a field back to the default; {} changes nothing", () => {
		expect(mergeBgStyle(current, { color: null }, defaults)).toEqual({
			color: "#e0e0e0",
			opacity: 0.8,
		});
		expect(mergeBgStyle(current, { color: null, opacity: null }, defaults)).toEqual(defaults);
		expect(mergeBgStyle(current, {}, defaults)).toEqual(current);
	});

	it("ignores invalid values", () => {
		expect(mergeBgStyle(current, { color: "whte", opacity: Number.NaN }, defaults)).toEqual(
			current,
		);
	});
});

describe("bgStylePatchTargets", () => {
	it("no target reaches every pattern; a target only its own", () => {
		expect(bgStylePatchTargets({}, "grid")).toBe(true);
		expect(bgStylePatchTargets({ target: "grid" }, "grid")).toBe(true);
		expect(bgStylePatchTargets({ target: "dots" }, "grid")).toBe(false);
	});
});

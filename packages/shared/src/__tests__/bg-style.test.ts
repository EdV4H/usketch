import { describe, expect, it } from "vitest";
import { resolveBgStyle } from "../utils/bg-style.js";

const fallback = { color: "#e0e0e0", opacity: 0.5 };

describe("resolveBgStyle", () => {
	it("keeps valid fields", () => {
		expect(resolveBgStyle({ color: "#fff", opacity: 0.2 }, fallback)).toEqual({
			color: "#fff",
			opacity: 0.2,
		});
	});

	it("falls back for missing or invalid fields", () => {
		expect(resolveBgStyle(undefined, fallback)).toEqual(fallback);
		expect(resolveBgStyle({}, fallback)).toEqual(fallback);
		expect(resolveBgStyle({ color: "  ", opacity: Number.NaN }, fallback)).toEqual(fallback);
	});

	it("clamps opacity into 0–1", () => {
		expect(resolveBgStyle({ opacity: 2 }, fallback).opacity).toBe(1);
		expect(resolveBgStyle({ opacity: -1 }, fallback).opacity).toBe(0);
	});
});

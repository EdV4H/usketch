import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getEditingLabel, handleConnectorClick, setEditingLabel } from "./connector-label.js";

describe("handleConnectorClick", () => {
	beforeEach(() => {
		vi.useFakeTimers();
		setEditingLabel(null);
	});
	afterEach(() => {
		vi.useRealTimers();
		setEditingLabel(null);
	});

	it("opens the editor on the second click within 400ms", () => {
		handleConnectorClick("c1");
		expect(getEditingLabel()).toBeNull();
		vi.advanceTimersByTime(200);
		handleConnectorClick("c1");
		expect(getEditingLabel()).toBe("c1");
	});

	it("does not open it when the second click is late or on another connector", () => {
		handleConnectorClick("c1");
		vi.advanceTimersByTime(500);
		handleConnectorClick("c1");
		expect(getEditingLabel()).toBeNull();
		handleConnectorClick("c2");
		expect(getEditingLabel()).toBeNull();
	});
});

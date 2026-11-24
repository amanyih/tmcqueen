import { describe, expect, it } from "vitest";
import { CUSTOM_MAX_CHARS, normalizeCustomText } from "./custom-text";

describe("normalizeCustomText", () => {
	it("makes pasted text typeable", () => {
		expect(normalizeCustomText("  “It’s” — done…\n\n\tnext line ")).toBe(
			'"It\'s" - done... next line',
		);
	});

	it("caps the length", () => {
		expect(normalizeCustomText("a ".repeat(5000)).length).toBeLessThanOrEqual(
			CUSTOM_MAX_CHARS,
		);
	});
});

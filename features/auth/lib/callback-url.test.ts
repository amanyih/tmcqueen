import { describe, expect, it } from "vitest";
import { DEFAULT_AFTER_LOGIN, safeCallbackURL } from "./callback-url";

describe("safeCallbackURL", () => {
	it("keeps same-origin relative paths", () => {
		expect(safeCallbackURL("/typing/race/abc?x=1")).toBe(
			"/typing/race/abc?x=1",
		);
	});

	it.each([
		undefined,
		"",
		"https://evil.com",
		"//evil.com",
		"/\\evil.com",
		"/login",
	])("falls back for %s", (value) => {
		expect(safeCallbackURL(value)).toBe(DEFAULT_AFTER_LOGIN);
	});
});

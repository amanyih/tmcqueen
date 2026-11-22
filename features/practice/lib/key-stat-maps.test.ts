import { describe, expect, it } from "vitest";
import { mergeMaps } from "./key-stat-maps";

describe("stat maps", () => {
	it("adds counts key by key", () => {
		expect(
			mergeMaps(
				{ a: [10, 1, 1000, 9] },
				{ a: [5, 0, 400, 5], b: [2, 2, 0, 0] },
			),
		).toEqual({ a: [15, 1, 1400, 14], b: [2, 2, 0, 0] });
	});
});

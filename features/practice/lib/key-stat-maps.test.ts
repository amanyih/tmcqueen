import { describe, expect, it } from "vitest";
import { fromServerRows, mergeMaps } from "./key-stat-maps";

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

describe("fromServerRows", () => {
	it("keeps how much was typed but takes misses and speed from recent rates", () => {
		expect(
			fromServerRows([
				{
					key: "q",
					attempts: 20,
					misses: 10,
					latencySum: 5000,
					latencyCount: 20,
					errorRate: 0.1,
					avgLatency: 200,
				},
			]),
		).toEqual({ q: [20, 2, 4000, 20] });
	});

	it("has no time for a key never timed", () => {
		expect(
			fromServerRows([
				{
					key: "z",
					attempts: 3,
					misses: 3,
					latencySum: 0,
					latencyCount: 0,
					errorRate: 1,
					avgLatency: null,
				},
			]),
		).toEqual({ z: [3, 3, 0, 0] });
	});
});

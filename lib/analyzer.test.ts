import { describe, expect, it } from "vitest";
import type { WordType } from "@/types";
import { analyzer, consistency } from "./analyzer";

const word = (
	letters: [string, "correct" | "incorrect" | "pending"][],
): WordType => ({
	completed: false,
	letters: letters.map(([char, status]) => ({ char, status })),
});

describe("analyzer", () => {
	it("returns finite 0-100 scoring values", () => {
		const result = analyzer(
			[
				word([
					["h", "correct"],
					["i", "incorrect"],
				]),
			],
			12_000,
			"words",
		);

		expect(result.wpm).toBe(1);
		expect(result.rawWpm).toBe(2);
		expect(result.accuracy).toBe(50);
		expect(Number.isFinite(result.wpm)).toBe(true);
	});

	it("handles empty attempts without NaN", () => {
		const result = analyzer([], 0);

		expect(result.wpm).toBe(0);
		expect(result.rawWpm).toBe(0);
		expect(result.accuracy).toBe(0);
	});
});

describe("scoring details", () => {
	it("ignores unreached words and spaces in word counts", () => {
		const result = analyzer(
			[
				word([
					["a", "correct"],
					["b", "correct"],
				]),
				word([[" ", "correct"]]),
				word([
					["c", "incorrect"],
					["d", "pending"],
				]),
				word([[" ", "pending"]]),
				word([["e", "pending"]]),
			],
			60_000,
		);
		expect(result.correctWords).toBe(1);
		expect(result.incorrectWords).toBe(1);
		expect(result.totalWords).toBe(2);
		expect(result.totalCharacters).toBe(4);
		expect(result.incorrectCharacters).toBe(1);
	});
});

describe("consistency", () => {
	const at = (...seconds: number[]) =>
		seconds.map((s) => ({ t: s * 1000, correct: true }));

	it("is 100 for a perfectly steady pace", () => {
		expect(consistency(at(0, 0.5, 1, 1.5, 2, 2.5))).toBe(100);
	});

	it("drops for bursty typing", () => {
		const bursty = consistency(at(0, 0.1, 0.2, 0.3, 0.4, 3.0));
		expect(bursty).toBeLessThan(50);
		expect(bursty).toBeGreaterThanOrEqual(0);
	});

	it("handles tiny samples", () => {
		expect(consistency([])).toBe(0);
		expect(consistency(at(0))).toBe(100);
	});
});

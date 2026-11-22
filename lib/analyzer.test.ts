import { describe, expect, it } from "vitest";
import type { WordType } from "@/types";
import { analyzer } from "./analyzer";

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

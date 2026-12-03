import { describe, expect, it } from "vitest";
import { formatDuration, testLabel } from "./format";
import { levelFromXp } from "./level";

describe("levelFromXp", () => {
	it("each level takes 250 XP more than the one before", () => {
		expect(levelFromXp(0)).toEqual({ level: 1, into: 0, span: 250 });
		expect(levelFromXp(249)).toEqual({ level: 1, into: 249, span: 250 });
		expect(levelFromXp(250)).toEqual({ level: 2, into: 0, span: 500 });
		expect(levelFromXp(750)).toEqual({ level: 3, into: 0, span: 750 });
		expect(levelFromXp(2450)).toEqual({ level: 4, into: 950, span: 1000 });
	});
});

describe("formatDuration", () => {
	it("shows minutes, then hours and minutes", () => {
		expect(formatDuration(0)).toBe("0m");
		expect(formatDuration(29_000)).toBe("0m");
		expect(formatDuration(59 * 60_000)).toBe("59m");
		expect(formatDuration(90 * 60_000)).toBe("1h 30m");
		expect(formatDuration(5_400_000)).toBe("1h 30m");
	});
});

describe("testLabel", () => {
	it("names timed and word tests", () => {
		expect(testLabel("TIME", 30)).toBe("30s");
		expect(testLabel("WORDS", 25)).toBe("25 words");
	});
});

import { describe, expect, it } from "vitest";
import { toKeyInfo, zoneOf } from "../components/dashboard/comfort-keyboard";
import { metricsFromResult, type ResultDetail } from "./metrics-from-result";

const saved: ResultDetail = {
	id: "r1",
	kind: "free",
	wpm: 70,
	rawWpm: 75,
	accuracy: 96,
	consistency: 88,
	burst: 101,
	duration: 30_000,
	mode: "TIME",
	submode: 30,
	testLanguage: "english",
	punctuation: false,
	numbers: false,
	charactersTotal: 200,
	charStats: { correct: 190, incorrect: 4, corrected: 6, keystrokes: 200 },
	wpmSeries: [60, 70],
	rawSeries: [65, 75],
	errorSeries: [0, 1],
	keySpacing: [100, 200, 3000],
	keyStats: { a: [10, 0, 1500, 10], q: [4, 2, 1200, 2], j: [5, 1, 1000, 4] },
	bigramStats: { qu: [3, 1, 900, 3], th: [5, 0, 600, 5] },
	createdAt: "2026-11-20T10:00:00Z",
};

describe("metricsFromResult", () => {
	it("rebuilds the lap report from stored fields", () => {
		const m = metricsFromResult(saved);
		expect(m.series).toEqual([
			{ second: 1, wpm: 60, raw: 65, errors: 0 },
			{ second: 2, wpm: 70, raw: 75, errors: 1 },
		]);
		expect(m.worstKeys.map((k) => k.key)).toEqual(["q", "j"]);
		expect(m.keys.find((k) => k.key === "a")?.avgLatency).toBe(150);
		expect(m.slowestBigrams[0].bigram).toBe("qu");
		// Fingers from the QWERTY map: a = left pinky, j = right index.
		expect(m.fingers.map((f) => f.finger)).toEqual(
			expect.arrayContaining(["L-pinky", "R-index"]),
		);
		expect(m.hands.left).toBe(14);
		// Pauses over 1.5 s don't count toward the spread, but are the longest pause.
		expect(m.rhythm).toEqual({ latencyStdDev: 50, longestPause: 3000 });
		expect(m.slowestWords).toEqual([]);
	});

	it("copes with older results without key data", () => {
		const m = metricsFromResult({
			...saved,
			keyStats: null,
			bigramStats: null,
			charStats: null,
		});
		expect(m.keys).toEqual([]);
		expect(m.chars.keystrokes).toBe(200);
	});
});

describe("comfort zones", () => {
	const key = (attempts: number, misses: number, ms: number) =>
		toKeyInfo({
			key: "a",
			attempts,
			misses,
			latencySum: ms * attempts,
			latencyCount: attempts,
		});
	it("needs data, then grades speed and accuracy", () => {
		expect(zoneOf(key(5, 0, 150))).toBe("unknown");
		expect(zoneOf(key(100, 1, 150))).toBe("comfortable"); // 80 wpm, 99%
		expect(zoneOf(key(100, 6, 150))).toBe("shaky"); // 94%
		expect(zoneOf(key(100, 15, 150))).toBe("avoid"); // 85%
		expect(zoneOf(key(100, 0, 600))).toBe("avoid"); // 20 wpm
	});
});

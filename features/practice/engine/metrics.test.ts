import { describe, expect, it } from "vitest";
import { computeMetrics, consistency, perSecond } from "./metrics";
import {
	backspace,
	createEngine,
	type EngineState,
	typeChar,
} from "./typing-engine";

type Step = string | "⌫";

/** Plays keys (one every `gap` ms from t=1000) through the real engine. */
function play(text: string[], steps: Step[], gap = 100): EngineState {
	let state = createEngine(text);
	steps.forEach((key, i) => {
		const t = 1000 + i * gap;
		state = key === "⌫" ? backspace(state, t) : typeChar(state, key, t);
	});
	return state;
}

const keys = (s: string) => Array.from(s);

function score(state: EngineState, durationMs?: number) {
	return computeMetrics({
		words: state.words,
		keystrokes: state.keystrokes,
		startedAt: state.startedAt ?? 0,
		durationMs: durationMs ?? (state.finishedAt ?? 0) - (state.startedAt ?? 0),
	});
}

describe("practice metrics", () => {
	it("scores a clean run", () => {
		// h i ␣ y o at 200ms intervals → 800ms, 5 net characters.
		const m = score(play(["hi", "yo"], keys("hi yo"), 200));
		expect(m.wpm).toBe(75); // 5 / 5 / (0.8s / 60)
		expect(m.rawWpm).toBe(75);
		expect(m.accuracy).toBe(100);
		expect(m.words).toEqual({ correct: 2, incorrect: 0 });
		expect(m.chars).toEqual({
			correct: 5,
			incorrect: 0,
			corrected: 0,
			keystrokes: 5,
		});
		// "yo" timed from the space: 2 chars in 400ms → 60 wpm.
		expect(m.burst).toBe(60);
		expect(m.worstKeys).toEqual([]);
	});

	it("counts corrected mistakes against accuracy but not WPM", () => {
		const state = play(["hi", "yo"], ["h", "x", "⌫", "i", " ", "y", "o"]);
		expect(state.backspaces).toEqual([1200]);
		const m = score(state); // 600ms
		expect(m.wpm).toBe(100); // 5 net chars
		expect(m.rawWpm).toBe(120); // 6 keystrokes
		expect(m.accuracy).toBeCloseTo(83.33, 2);
		expect(m.chars).toMatchObject({ incorrect: 0, corrected: 1 });
		expect(m.worstKeys[0]).toMatchObject({
			key: "i",
			attempts: 2,
			misses: 1,
			rate: 0.5,
			typedAs: "x",
		});
	});

	it("drops uncorrected words from WPM", () => {
		const m = score(play(["hi", "yo"], keys("hx yo"))); // 400ms
		expect(m.wpm).toBe(60); // "yo" = 2 chars: no space after a wrong word
		expect(m.accuracy).toBe(80);
		expect(m.words).toEqual({ correct: 1, incorrect: 1 });
		expect(m.chars).toMatchObject({ incorrect: 1, corrected: 0 });
	});

	it("credits a correct partial last word in timed tests", () => {
		const state = play(["hi", "yo", "go"], keys("hi y"));
		const m = score(state, 600);
		// "hi" + ␣ + "y" = 4 chars over 0.6s
		expect(m.wpm).toBe(80);
		expect(m.words).toEqual({ correct: 1, incorrect: 0 });
	});

	it("ignores keystrokes after a timed test's deadline", () => {
		const state = play(["hello"], keys("hello"), 500); // last at +2000
		const m = score(state, 1000);
		expect(m.chars.keystrokes).toBe(3);
	});

	it("handles Ethiopic syllables as single characters", () => {
		const m = score(play(["ሰላም", "ልጅ"], Array.from("ሰላም ልጅ"), 200));
		expect(m.chars.correct).toBe(6);
		expect(m.accuracy).toBe(100);
	});

	it("handles an empty attempt without NaN", () => {
		const m = computeMetrics({
			words: [],
			keystrokes: [],
			startedAt: 0,
			durationMs: 0,
		});
		expect(m).toMatchObject({ wpm: 0, rawWpm: 0, accuracy: 0, burst: 0 });
	});
});

describe("deep metrics", () => {
	it("times keys and bigrams from the previous keystroke", () => {
		const m = score(play(["hi", "yo"], keys("hi yo"), 200));
		const key = (k: string) => m.keys.find((s) => s.key === k);
		expect(key("h")).toMatchObject({ attempts: 1, latencyCount: 0 });
		expect(key("i")).toMatchObject({ avgLatency: 200, latencyCount: 1 });
		expect(m.bigrams.map((b) => [b.bigram, b.avgLatency])).toEqual([
			["hi", 200],
			["yo", 200],
		]);
	});

	it("ignores long pauses when timing", () => {
		const m = score(play(["ab"], keys("ab"), 4000));
		expect(m.keys.find((k) => k.key === "b")?.avgLatency).toBeNull();
		expect(m.rhythm.longestPause).toBe(4000);
	});

	it("reports mix-ups, fingers, hands and where errors happen", () => {
		const m = score(play(["hi", "yo"], keys("hx yo")));
		expect(m.confusions).toEqual([{ expected: "i", typed: "x", count: 1 }]);
		expect(m.errorPositions).toEqual({ start: 0, middle: 0, end: 1 });
		const finger = (f: string) => m.fingers.find((x) => x.finger === f);
		expect(finger("R-index")).toMatchObject({ attempts: 2 }); // h, y
		expect(finger("R-middle")).toMatchObject({ attempts: 1, misses: 1 }); // i
		expect(m.hands).toMatchObject({ right: 4, rightMisses: 1, left: 0 });
	});
});

describe("per-second series", () => {
	it("buckets keystrokes and scales a partial last second", () => {
		const k = (t: number, correct = true) => ({
			t,
			correct,
			expected: "a",
			typed: correct ? "a" : "b",
			word: 0,
			index: 0,
			latency: null,
		});
		const series = perSecond(
			[k(0), k(100), k(900, false), k(1500), k(2100), k(2200)],
			0,
			2500,
		);
		expect(series.map((s) => s.errors)).toEqual([1, 0, 0]);
		expect(series[0].raw).toBe(36); // 3 keys in 1s
		expect(series[2].raw).toBe(48); // 2 keys in 0.5s
		expect(series[2].wpm).toBe(24); // 5 correct keys over 2.5s
	});
});

describe("consistency", () => {
	it("is 100 for a perfectly steady pace and drops with variation", () => {
		expect(consistency([60, 60, 60])).toBe(100);
		expect(consistency([])).toBe(0);
		const steady = consistency([58, 62, 60, 61]);
		const bursty = consistency([20, 120, 30, 110]);
		expect(steady).toBeGreaterThan(90);
		expect(bursty).toBeLessThan(60);
	});
});

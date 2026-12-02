import { describe, expect, it } from "vitest";
import { wordsFromLetters } from "./drills";
import { cleanLesson, START_LETTERS } from "./lessons";
import { computeMetrics, netCharacters } from "./metrics";
import { buildModel, cleanStats, smartWords } from "./smart-words";
import { backspace, createEngine, typeChar } from "./typing-engine";

const typeAll = (
	text: string,
	state = createEngine(["hi", "yo"]),
	gap = 100,
	from = 1000,
) =>
	Array.from(text).reduce((s, ch, i) => typeChar(s, ch, from + i * gap), state);

describe("counting", () => {
	it("ignores keys pressed after a timed test's limit", () => {
		// 1s limit; keys every 300ms from t=1000: only 0, 300, 600, 900 count.
		const state = typeAll(
			"hi yo",
			createEngine(["hi", "yo"], { limitMs: 1000 }),
			300,
		);
		expect(state.keystrokes).toHaveLength(4);
		expect(state.words[2].letters[0].status).toBe("correct");
		expect(state.words[2].letters[1].status).toBe("pending");
		// Backspace after the limit doesn't change the text either.
		expect(backspace(state, 2500)).toBe(state);
	});

	it("never lets time run backwards between keys", () => {
		let state = typeChar(createEngine(["hi"]), "h", 1000);
		state = typeChar(state, "i", 990);
		expect(state.keystrokes[1].t).toBe(1000);
		expect(state.finishedAt).toBe(1000);
	});

	it("counts a space only after a correct word", () => {
		const engine = createEngine(["hi", "yo", "ok"]);
		// "hx yo ok": the first word is wrong, so its space doesn't count.
		const state = typeAll("hx yo ok", engine);
		expect(netCharacters(state.words)).toBe(5); // "yo" + " " + "ok"
		const clean = typeAll("hi yo ok", createEngine(["hi", "yo", "ok"]));
		expect(netCharacters(clean.words)).toBe(8);
	});

	it("agrees with the result screen's wpm", () => {
		const state = typeAll("hx yo ok", createEngine(["hi", "yo", "ok"]), 200);
		const m = computeMetrics({
			words: state.words,
			keystrokes: state.keystrokes,
			startedAt: 1000,
			durationMs: 1400,
		});
		expect(m.wpm).toBeCloseTo(5 / 5 / (1.4 / 60), 1);
	});
});

describe("key timing for training", () => {
	it("doesn't time a key pressed right after a mistake", () => {
		const state = typeAll("hx");
		let next = backspace(state, 1300);
		next = typeChar(next, "i", 1400);
		// "x" was wrong; the "i" after the correction isn't timed.
		expect(next.keystrokes[2].latency).toBeNull();
	});

	it("doesn't time a key pressed after a backspace", () => {
		let state = typeAll("h");
		state = typeChar(state, "i", 1100);
		state = backspace(state, 1200);
		state = typeChar(state, "i", 1500);
		expect(state.keystrokes[2].latency).toBeNull();
	});

	it("times keys in a clean run", () => {
		const state = typeAll("hi");
		expect(state.keystrokes[1].latency).toBe(100);
	});
});

describe("training data", () => {
	it("adds upper and lower case together", () => {
		expect(cleanStats({ A: [10, 2, 1000, 8], a: [30, 0, 3000, 30] })).toEqual({
			a: [40, 2, 4000, 38],
		});
	});

	it("repairs impossible values instead of trusting them", () => {
		const map = {
			e: [10, 50, 900, 99],
			x: [-5, 1, 1, 1],
			q: ["7", null, 1, 1],
			z: [Number.NaN, 0, 0, 0],
		} as unknown as Parameters<typeof cleanStats>[0];
		expect(cleanStats(map)).toEqual({ e: [10, 10, 0, 0] });
	});

	it("still picks real words from a damaged model", () => {
		const model = buildModel(
			{ a: [Number.POSITIVE_INFINITY, 1, 1, 1] } as never,
			null as never,
		);
		const words = smartWords(["cat", "dog", "sun"], model, 20);
		expect(words).toHaveLength(20);
		expect(words.every((w) => ["cat", "dog", "sun"].includes(w))).toBe(true);
	});

	it("repairs a damaged lesson", () => {
		expect(cleanLesson(null).unlocked).toBe(START_LETTERS);
		expect(cleanLesson({ unlocked: -3, keys: { E: [40, 2, 3.7] } })).toEqual({
			unlocked: START_LETTERS,
			keys: { e: [40, 1, 3] },
		});
		expect(cleanLesson({ unlocked: 9, keys: { a: ["x", 1, 1] } })).toEqual({
			unlocked: 9,
			keys: {},
		});
	});

	it("gives a drill real words even when no word has its letters", () => {
		const words = wordsFromLetters(["кот", "дом"], new Set(["q", "w"]), 5);
		expect(words).toHaveLength(5);
		expect(words.every(Boolean)).toBe(true);
	});
});

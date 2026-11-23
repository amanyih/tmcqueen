import { describe, expect, it } from "vitest";
import english from "@/public/static/english_10k.json";
import {
	punctuate,
	rowLetters,
	withCapitals,
	withNumbers,
	wordsFromLetters,
	wordsWithKeys,
} from "./drills";
import {
	isComfortable,
	lessonWords,
	letterOrder,
	newLesson,
	START_LETTERS,
	updateLesson,
} from "./lessons";
import type { KeyStat } from "./metrics";
import {
	beta,
	buildModel,
	emptyModel,
	focusOf,
	smartWords,
	wordScore,
} from "./smart-words";

/** Small deterministic RNG (mulberry32). */
function seeded(seed: number) {
	let a = seed;
	return () => {
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

const pool = (english.words as string[]).map((w) => w.toLowerCase());
const letters = "abcdefghijklmnopqrstuvwxyz".split("");

/** A typist who is fine everywhere except `weak`, which they miss a lot. */
function history(weak: string, presses = 200) {
	const keyStats: Record<string, [number, number, number, number]> = {};
	for (const l of letters) {
		const bad = l === weak;
		keyStats[l] = [
			presses,
			bad ? presses / 4 : 2,
			presses * (bad ? 320 : 160),
			presses,
		];
	}
	return keyStats;
}

const share = (words: string[], letter: string) =>
	words.filter((w) => w.includes(letter)).length / words.length;

describe("smart words", () => {
	it("is plain random with no history", () => {
		expect(beta(0)).toBe(0);
		const words = smartWords(pool, emptyModel(), 50, seeded(1));
		expect(words).toHaveLength(50);
		expect(focusOf(emptyModel())).toEqual({ keys: [], bigrams: [] });
	});

	it("leans on weak keys once there is history", () => {
		const model = buildModel(history("z"), {});
		expect(beta(model.keystrokes)).toBe(2.5);
		expect(focusOf(model).keys[0]).toBe("z");
		expect(wordScore("zoo", model)).toBeGreaterThan(wordScore("the", model));

		// Over five seeded tests, "z" shows up far more often than at random.
		let smart = 0;
		let plain = 0;
		for (let seed = 1; seed <= 5; seed++) {
			smart += share(smartWords(pool, model, 100, seeded(seed)), "z");
			plain += share(smartWords(pool, emptyModel(), 100, seeded(seed)), "z");
		}
		console.info(`"z" share: smart ${smart / 5}, random ${plain / 5}`);
		expect(smart / 5).toBeGreaterThan(0.15);
		expect(smart).toBeGreaterThan(plain * 5);
	});

	it("weights weak letter pairs and avoids immediate repeats", () => {
		const bigrams = {
			th: [100, 30, 40000, 100] as [number, number, number, number],
			he: [100, 1, 12000, 100] as [number, number, number, number],
		};
		const model = buildModel(history("q", 50), bigrams);
		expect(model.bigrams.get("th")).toBeGreaterThan(
			model.bigrams.get("he") ?? 0,
		);
		const words = smartWords(pool.slice(0, 300), model, 40, seeded(3));
		expect(new Set(words).size).toBeGreaterThan(30);
	});
});

describe("drills", () => {
	it("row drills use row letters", () => {
		const home = rowLetters("qwerty", "home");
		expect([...home].join("")).toBe("asdfghjkl");
		const words = wordsFromLetters(pool, home, 30, seeded(2));
		expect(words.every((w) => [...w].every((c) => home.has(c)))).toBe(true);
		expect(words.some((w, i) => w === words[i - 1])).toBe(false);
		// The bottom row has no vowels: fall back to the closest words.
		const bottom = wordsFromLetters(
			pool,
			rowLetters("qwerty", "bottom"),
			30,
			seeded(2),
		);
		expect(bottom).toHaveLength(30);
	});

	it("key drills contain the chosen keys", () => {
		const words = wordsWithKeys(pool, ["x"], 30, seeded(4));
		expect(words.every((w) => w.includes("x"))).toBe(true);
	});

	it("decorates words with punctuation, numbers and capitals", () => {
		const base = pool.slice(0, 40);
		const punct = punctuate(base, seeded(5));
		expect(punct[0][0]).toMatch(/[A-Z]/);
		expect(punct.at(-1)).toMatch(/\.$/);
		expect(punct.join(" ")).toMatch(/[,.;:!?]/);
		expect(withNumbers(base, seeded(6)).some((w) => /\d/.test(w))).toBe(true);
		expect(withCapitals(base, seeded(7)).some((w) => /^[A-Z]/.test(w))).toBe(
			true,
		);
	});
});

describe("lessons", () => {
	const order = letterOrder(pool);
	const stat = (
		key: string,
		attempts: number,
		misses: number,
		ms: number,
	): KeyStat => ({
		key,
		attempts,
		misses,
		rate: misses / attempts,
		typedAs: null,
		latencySum: ms * attempts,
		latencyCount: attempts,
		avgLatency: ms,
	});

	it("orders letters by frequency", () => {
		expect(order.slice(0, 3)).toEqual(expect.arrayContaining(["e"]));
		expect(order.indexOf("e")).toBeLessThan(order.indexOf("z"));
	});

	it("builds lessons from real words using unlocked letters only", () => {
		const active = order.slice(0, START_LETTERS + 2);
		const words = lessonWords(pool, active, active.at(-1), 25, seeded(8));
		expect(words).toHaveLength(25);
		expect(words.every((w) => [...w].every((c) => active.includes(c)))).toBe(
			true,
		);
		expect(
			words.filter((w) => w.includes(active.at(-1) as string)).length,
		).toBeGreaterThan(5);
	});

	it("unlocks the next letter only when every letter is comfortable", () => {
		let state = newLesson();
		const active = order.slice(0, START_LETTERS);
		// Fast but sloppy on one letter: nothing unlocks.
		let step = updateLesson(
			state,
			order,
			active.map((l, i) => stat(l, 30, i === 0 ? 6 : 0, 200)),
		);
		expect(step.unlockedLetter).toBeNull();
		expect(isComfortable(step.state.keys[active[0]])).toBe(false);
		// Clean practice afterwards brings it up and unlocks the 7th letter.
		state = step.state;
		for (let i = 0; i < 3 && !step.unlockedLetter; i++) {
			step = updateLesson(
				state,
				order,
				active.map((l) => stat(l, 30, 0, 200)),
			);
			state = step.state;
		}
		expect(step.unlockedLetter).toBe(order[START_LETTERS]);
		expect(state.unlocked).toBe(START_LETTERS + 1);
		// Slow letters (400 ms ≈ 30 wpm) hold the next unlock back.
		const slow = updateLesson(
			state,
			order,
			order.slice(0, state.unlocked).map((l) => stat(l, 30, 0, 400)),
		);
		expect(slow.unlockedLetter).toBeNull();
	});
});

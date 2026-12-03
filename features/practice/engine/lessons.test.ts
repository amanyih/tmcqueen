import { describe, expect, it } from "vitest";
import {
	cleanLesson,
	comfort,
	isComfortable,
	keyWpm,
	lessonWords,
	letterOrder,
	MIN_PRESSES,
	newLesson,
	START_LETTERS,
	TARGET_ACCURACY,
	TARGET_WPM,
	updateLesson,
} from "./lessons";
import type { KeyStat } from "./metrics";

const stat = (
	key: string,
	attempts: number,
	misses: number,
	avgLatency: number | null,
): KeyStat => ({
	key,
	attempts,
	misses,
	rate: misses / attempts,
	typedAs: null,
	latencySum: (avgLatency ?? 0) * (attempts - misses),
	latencyCount: avgLatency ? attempts - misses : 0,
	avgLatency,
});

const ORDER = Array.from("etaoinshrdlu");
/** 35 wpm per key is 343 ms between keys; this is comfortably faster. */
const FAST = 200;

describe("letterOrder", () => {
	it("orders letters by weighted frequency, ignoring symbols and case", () => {
		expect(letterOrder(["Eee", "ea", "a-b", "b"]).slice(0, 2)).toEqual([
			"e",
			"a",
		]);
		expect(letterOrder(["it's"])).toEqual(["i", "t", "s"]);
	});

	it("weights common (early) words more than rare ones", () => {
		const words = ["x", ...Array(1000).fill("q")];
		// 1000 rare q's still beat a single common x…
		expect(letterOrder(words)[0]).toBe("q");
		// …but early words count more per appearance.
		expect(letterOrder(["x", "q"])[0]).toBe("x");
	});
});

describe("keyWpm", () => {
	it("turns ms per key into words per minute", () => {
		expect(keyWpm(240)).toBe(50);
		expect(keyWpm(0)).toBe(12_000);
	});
});

describe("cleanLesson", () => {
	it("starts fresh from anything unusable", () => {
		expect(cleanLesson(null)).toEqual(newLesson());
		expect(cleanLesson("lesson")).toEqual(newLesson());
	});

	it("clamps the unlocked count", () => {
		expect(cleanLesson({ unlocked: 2 }).unlocked).toBe(START_LETTERS);
		expect(cleanLesson({ unlocked: 9.7 }).unlocked).toBe(9);
		expect(cleanLesson({ unlocked: 10_000 }).unlocked).toBe(200);
		expect(cleanLesson({ unlocked: Number.NaN }).unlocked).toBe(START_LETTERS);
	});

	it("keeps sane key stats, clamps odd ones and drops broken ones", () => {
		const lesson = cleanLesson({
			unlocked: 7,
			keys: {
				E: [40, 0.97, 20],
				t: [900, 1.5, 3.8],
				a: ["fast", 1, 1],
				o: "nope",
				"": [1, 1, 1],
			},
		});
		expect(lesson.keys).toEqual({ e: [40, 0.97, 20], t: [400, 1, 3] });
	});
});

describe("updateLesson", () => {
	it("records a letter's first results as they are", () => {
		const { state } = updateLesson(newLesson(), ORDER, [
			stat("E", 10, 1, FAST),
		]);
		expect(state.keys.e).toEqual([60, 0.9, 10]);
	});

	it("moves existing averages by the share of new presses", () => {
		const start = { unlocked: 6, keys: { e: [30, 1, 30] } } as ReturnType<
			typeof newLesson
		>;
		// 15 presses of 30-press window: halfway to the new values.
		const { state } = updateLesson(start, ORDER, [stat("e", 15, 3, FAST)]);
		expect(state.keys.e).toEqual([45, 0.9, 45]);
	});

	it("ignores keys outside the lesson and keys never pressed", () => {
		const { state } = updateLesson(newLesson(), ORDER, [
			stat("z", 10, 0, FAST),
			{ ...stat("e", 1, 0, FAST), attempts: 0 },
		]);
		expect(state.keys).toEqual({});
	});

	it("unlocks the next letter once every unlocked letter is comfortable", () => {
		const ready = ORDER.slice(0, START_LETTERS).map((k) =>
			stat(k, MIN_PRESSES, 0, FAST),
		);
		const result = updateLesson(newLesson(), ORDER, ready);
		expect(result.unlockedLetter).toBe(ORDER[START_LETTERS]);
		expect(result.state.unlocked).toBe(START_LETTERS + 1);
	});

	it("waits while any unlocked letter is slow, sloppy or under-practised", () => {
		const base = ORDER.slice(0, START_LETTERS).map((k) =>
			stat(k, MIN_PRESSES, 0, FAST),
		);
		for (const weak of [
			stat("e", MIN_PRESSES, 0, 400),
			stat("e", MIN_PRESSES, 3, FAST),
			stat("e", MIN_PRESSES - 1, 0, FAST),
		]) {
			const result = updateLesson(newLesson(), ORDER, [weak, ...base.slice(1)]);
			expect(result.unlockedLetter).toBeNull();
			expect(result.state.unlocked).toBe(START_LETTERS);
		}
	});

	it("stops at the end of the alphabet", () => {
		const all = ORDER.map((k) => stat(k, MIN_PRESSES, 0, FAST));
		const result = updateLesson(
			{ unlocked: ORDER.length, keys: {} },
			ORDER,
			all,
		);
		expect(result.unlockedLetter).toBeNull();
		expect(result.state.unlocked).toBe(ORDER.length);
	});
});

describe("comfort", () => {
	it("is the weakest of speed, accuracy and practice", () => {
		expect(comfort(undefined)).toBe(0);
		expect(comfort([TARGET_WPM, TARGET_ACCURACY, MIN_PRESSES])).toBe(1);
		expect(comfort([TARGET_WPM / 2, 1, 100])).toBe(0.5);
		expect(comfort([100, 1, MIN_PRESSES / 3])).toBeCloseTo(1 / 3);
		expect(isComfortable([TARGET_WPM, TARGET_ACCURACY, MIN_PRESSES])).toBe(
			true,
		);
	});
});

describe("lessonWords", () => {
	const pool = [
		"tea",
		"eat",
		"ate",
		"net",
		"ten",
		"tan",
		"ant",
		"toe",
		"tone",
		"note",
		"oat",
		"neat",
		"at",
		"on",
		"no",
		"to",
		"an",
		"zebra",
		"quick",
		"tent",
		"teen",
		"tot",
		"nan",
		"eon",
		"one",
	];
	const letters = Array.from("etaon");
	const random = (() => {
		let s = 42;
		return () => {
			s = (s * 16807) % 2147483647;
			return (s - 1) / 2147483646;
		};
	})();

	it("uses only unlocked letters", () => {
		const words = lessonWords(pool, letters, undefined, 100, random);
		expect(words).toHaveLength(100);
		for (const w of words) {
			expect(Array.from(w).every((c) => letters.includes(c))).toBe(true);
		}
	});

	it("leans on the newest letter", () => {
		const words = lessonWords(pool, letters, "o", 400, random);
		const withO = words.filter((w) => w.includes("o")).length;
		expect(withO / words.length).toBeGreaterThan(0.5);
	});

	it("allows one locked letter when the alphabet is too short", () => {
		const words = lessonWords(
			["ab", "ba", "abc", "cab", "abd", "xyz"],
			["a", "b"],
			undefined,
			50,
			random,
		);
		expect(words).not.toContain("xyz");
		expect(words.every((w) => w.length > 1)).toBe(true);
	});

	it("falls back to common words rather than an empty lesson", () => {
		expect(lessonWords(["xyz", "qrs"], ["a"], "a", 3, random)).toHaveLength(3);
	});
});

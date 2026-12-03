import { describe, expect, it } from "vitest";
import {
	punctuate,
	rowLetters,
	withCapitals,
	withNumbers,
	wordsFromLetters,
	wordsWithKeys,
} from "./drills";

/** A repeatable stand-in for Math.random. */
function seeded(seed = 1) {
	// Small seeds start with tiny values; mix them first.
	let s = (seed * 48271 + 12345) % 2147483647;
	return () => {
		s = (s * 16807) % 2147483647;
		return (s - 1) / 2147483646;
	};
}

const HOME_WORDS = [
	"sad",
	"dash",
	"flash",
	"glass",
	"hall",
	"lash",
	"salad",
	"falls",
	"gash",
	"jag",
	"lad",
	"ash",
	"has",
	"gal",
	"flask",
	"shall",
	"skald",
	"alas",
	"glad",
	"half",
	"dad",
	"add",
];
const OTHER_WORDS = ["the", "quick", "brown", "fox", "jumps", "over"];

describe("rowLetters", () => {
	it("returns only the letters on a row", () => {
		expect([...rowLetters("qwerty", "home")]).toEqual(Array.from("asdfghjkl"));
		expect([...rowLetters("qwerty", "bottom")]).toEqual(Array.from("zxcvbnm"));
	});

	it("follows the layout", () => {
		expect(rowLetters("azerty", "top").has("a")).toBe(true);
		expect(rowLetters("azerty", "top").has("q")).toBe(false);
	});
});

describe("wordsFromLetters", () => {
	const home = rowLetters("qwerty", "home");

	it("uses only words made entirely of the row when there are enough", () => {
		const words = wordsFromLetters(
			[...HOME_WORDS, ...OTHER_WORDS],
			home,
			100,
			seeded(),
		);
		expect(words).toHaveLength(100);
		for (const w of words) {
			expect(Array.from(w).every((c) => home.has(c))).toBe(true);
		}
	});

	it("falls back to the words with the most row letters", () => {
		const words = wordsFromLetters(
			["sad", "salt", "zzz", "xyz", "shot"],
			home,
			30,
			seeded(),
		);
		expect(words).not.toContain("zzz");
		expect(words).not.toContain("xyz");
		expect(new Set(words)).toEqual(new Set(["sad", "salt", "shot"]));
	});

	it("gives ordinary words when no word uses the row", () => {
		expect(
			wordsFromLetters(["xyz", "zzz"], home, 4, seeded()).every((w) =>
				["xyz", "zzz"].includes(w),
			),
		).toBe(true);
	});

	it("rarely repeats a word straight after itself", () => {
		const words = wordsFromLetters(HOME_WORDS, home, 200, seeded(7));
		const repeats = words.filter((w, i) => w === words[i - 1]).length;
		expect(repeats).toBe(0);
	});

	it("returns nothing from an empty pool", () => {
		expect(wordsFromLetters([], home, 10)).toEqual([]);
	});
});

describe("wordsWithKeys", () => {
	const pool = [
		"zebra",
		"zoo",
		"zone",
		"lazy",
		"fizz",
		"maze",
		"size",
		"zero",
		"doze",
		"quiz",
		"apple",
		"pear",
	];

	it("picks words containing any of the keys, ignoring case", () => {
		const words = wordsWithKeys(pool, ["Z"], 50, seeded());
		expect(words.every((w) => w.includes("z"))).toBe(true);
	});

	it("uses the whole pool when too few words match", () => {
		const words = wordsWithKeys(pool, ["q"], 200, seeded());
		expect(words.some((w) => !w.includes("q"))).toBe(true);
	});

	it("treats no keys as no filter", () => {
		expect(wordsWithKeys(pool, [], 5, seeded())).toHaveLength(5);
	});
});

describe("punctuate", () => {
	const words = Array.from({ length: 60 }, (_, i) => `word${i}`);
	const out = punctuate(words, seeded(3));

	it("starts with a capital and ends with a full stop", () => {
		expect(out[0]).toMatch(/^"?\(?W/);
		expect(out.at(-1)).toMatch(/\.$/);
	});

	it("capitalises the word after a sentence ends", () => {
		out.forEach((word, i) => {
			if (i > 0 && /[.!?]["')]?$/.test(out[i - 1])) {
				expect(word).toMatch(/^["(]?W/);
			}
		});
	});

	it("keeps every word", () => {
		expect(out).toHaveLength(words.length);
		out.forEach((w, i) => {
			expect(w.toLowerCase()).toContain(words[i]);
		});
	});
});

describe("withNumbers", () => {
	it("replaces some words with numbers, percentages or years", () => {
		const out = withNumbers(Array(200).fill("word"), seeded(5));
		const numbers = out.filter((w) => w !== "word");
		expect(numbers.length).toBeGreaterThan(40);
		expect(numbers.length).toBeLessThan(120);
		for (const n of numbers) expect(n).toMatch(/^\d+%?$/);
	});
});

describe("withCapitals", () => {
	it("capitalises about half, shouts a few short words", () => {
		const out = withCapitals(Array(400).fill("word"), seeded(9));
		const title = out.filter((w) => w === "Word").length;
		const upper = out.filter((w) => w === "WORD").length;
		expect(title).toBeGreaterThan(150);
		expect(title).toBeLessThan(250);
		expect(upper).toBeGreaterThan(0);
		expect(out.every((w) => w.toLowerCase() === "word")).toBe(true);
	});

	it("never shouts long words", () => {
		const out = withCapitals(Array(200).fill("keyboard"), seeded(2));
		expect(out).not.toContain("KEYBOARD");
	});
});

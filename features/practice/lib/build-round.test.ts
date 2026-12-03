import { beforeEach, describe, expect, it, vi } from "vitest";
import { emptyModel } from "../engine/smart-words";
import { type PracticeParams, practiceDefaults } from "../search-params";
import { buildRound, initialWordCount, type RoundContext } from "./build-round";

const words = vi.hoisted(() => ({
	list: [] as string[],
	getWords: vi.fn(),
}));
const fetchDaily = vi.hoisted(() => vi.fn());
const getPassage = vi.hoisted(() => vi.fn());
const customText = vi.hoisted(() => ({ value: "" }));

vi.mock("@/lib/word-reader", async (actual) => ({
	...(await actual<typeof import("@/lib/word-reader")>()),
	loadWordList: vi.fn(async () => words.list),
	getWords: words.getWords,
}));
vi.mock("@/lib/text-reader", () => ({ getPassage }));
vi.mock("../hooks/use-daily", () => ({ fetchDaily }));
vi.mock("./custom-text", async (actual) => ({
	...(await actual<typeof import("./custom-text")>()),
	readCustomText: () => customText.value,
}));

const ENGLISH = [
	"the",
	"and",
	"that",
	"have",
	"for",
	"not",
	"with",
	"you",
	"this",
	"but",
	"his",
	"from",
	"they",
	"say",
	"her",
	"she",
	"will",
	"one",
	"all",
	"would",
	"there",
	"their",
	"what",
	"out",
	"about",
	"who",
	"get",
	"which",
	"go",
	"me",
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
	"zoo",
	"zebra",
	"lazy",
	"fizz",
	"maze",
	"size",
	"zero",
	"doze",
	"quiz",
	"jazz",
];

const params = (p: Partial<PracticeParams>): PracticeParams => ({
	...practiceDefaults,
	...p,
});

const ctx = (over: Partial<RoundContext> = {}): RoundContext => ({
	getModel: emptyModel,
	getLesson: () => ({ unlocked: 6, keys: {} }),
	recent: [],
	...over,
});

beforeEach(() => {
	words.list = ENGLISH;
	words.getWords.mockReset();
	words.getWords.mockImplementation(async ({ count }: { count: number }) =>
		Array(count).fill("plain"),
	);
	fetchDaily.mockReset();
	getPassage.mockReset();
	customText.value = "";
});

describe("initialWordCount", () => {
	it("gives timed tests enough words for fast typists, within bounds", () => {
		expect(initialWordCount(params({ mode: "time", subMode: 15 }))).toBe(60);
		expect(initialWordCount(params({ mode: "time", subMode: 60 }))).toBe(180);
		expect(initialWordCount(params({ mode: "time", subMode: 3600 }))).toBe(300);
	});

	it("gives word tests exactly their length", () => {
		expect(initialWordCount(params({ mode: "words", subMode: 25 }))).toBe(25);
	});
});

describe("buildRound", () => {
	it("free: ordinary words with the test's punctuation and numbers", async () => {
		const round = await buildRound(
			params({ punctuation: true, numbers: true }),
			ctx(),
			10,
		);
		expect(round).toEqual({ words: Array(10).fill("plain"), info: {} });
		expect(words.getWords).toHaveBeenCalledWith({
			language: "english",
			punctuation: true,
			numbers: true,
			count: 10,
		});
	});

	it("adaptive: words from the list with the model's focus", async () => {
		const model = {
			keys: new Map([["z", 4]]),
			bigrams: new Map(),
			keystrokes: 1000,
		};
		const round = await buildRound(
			params({ kind: "adaptive" }),
			ctx({ getModel: () => model }),
			40,
		);
		expect(round.words).toHaveLength(40);
		for (const w of round.words) expect(ENGLISH).toContain(w);
		expect(round.info.focus).toEqual({ keys: ["z"], bigrams: [] });
	});

	it("home row drill: words from the row, and which keys", async () => {
		const round = await buildRound(
			params({ kind: "drill", drill: "home" }),
			ctx(),
		);
		expect(round.info.drillKeys).toEqual(Array.from("asdfghjkl"));
		for (const w of round.words) {
			expect(Array.from(w).every((c) => "asdfghjkl".includes(c))).toBe(true);
		}
	});

	it("row drill without a keyboard layout explains the swap", async () => {
		words.list = ["नमस्ते", "भारत", "पानी"];
		const round = await buildRound(
			params({ kind: "drill", drill: "home", language: "hindi" }),
			ctx(),
		);
		expect(round.info.note).toMatch(/Latin-script keyboard/);
		expect(round.words.length).toBeGreaterThan(0);
	});

	it("picked keys: words with those keys, or a prompt when none are picked", async () => {
		const z = await buildRound(
			params({ kind: "drill", drill: "keys", keys: "z" }),
			ctx(),
		);
		expect(z.info.drillKeys).toEqual(["z"]);
		expect(z.words.every((w) => w.includes("z"))).toBe(true);

		const none = await buildRound(
			params({ kind: "drill", drill: "keys", keys: "" }),
			ctx(),
		);
		expect(none.info.note).toBe("Pick the keys to drill.");
	});

	it("weak keys drill without history says it needs a few tests", async () => {
		const round = await buildRound(
			params({ kind: "drill", drill: "weak" }),
			ctx(),
		);
		expect(round.info.note).toMatch(/No weak keys yet/);
		expect(round.words.length).toBe(30);
	});

	it("lesson: only unlocked letters, with what's next", async () => {
		const round = await buildRound(params({ kind: "lesson" }), ctx());
		const { letters, next } = round.info.lesson ?? {};
		expect(letters).toHaveLength(6);
		expect(next).toBeDefined();
		expect(letters).not.toContain(next);
	});

	it("daily: today's text and which day it is", async () => {
		fetchDaily.mockResolvedValue({
			id: "d1",
			date: "2026-12-03",
			text: "same words for everyone",
		});
		const round = await buildRound(params({ kind: "daily" }), ctx());
		expect(round.words).toEqual(["same", "words", "for", "everyone"]);
		expect(round.info.daily).toEqual({ id: "d1", date: "2026-12-03" });
		expect(fetchDaily).toHaveBeenCalledWith("english");
	});

	it("daily: when it can't load, a regular test with a note", async () => {
		fetchDaily.mockRejectedValue(new Error("offline"));
		const round = await buildRound(params({ kind: "daily" }), ctx());
		expect(round.words).toHaveLength(30);
		expect(round.info.note).toMatch(/Couldn't load today's challenge/);
	});

	it("custom: the saved text, or how to add one", async () => {
		customText.value = "my own words here";
		expect((await buildRound(params({ kind: "custom" }), ctx())).words).toEqual(
			["my", "own", "words", "here"],
		);
		customText.value = "";
		const empty = await buildRound(params({ kind: "custom" }), ctx());
		expect(empty.info.note).toMatch(/Paste your own text/);
		expect(empty.words.length).toBeGreaterThan(0);
	});

	it("text: a passage with its source, avoiding the last one", async () => {
		getPassage.mockResolvedValue({
			words: ["It", "was", "a", "dark", "night."],
			title: "A Book",
			author: "Someone",
		});
		const round = await buildRound(
			params({ kind: "text", passage: "short" }),
			ctx({ previousPassage: "Call me" }),
		);
		expect(round.words).toEqual(["It", "was", "a", "dark", "night."]);
		expect(round.info.passage).toEqual({ title: "A Book", author: "Someone" });
		expect(getPassage).toHaveBeenCalledWith("english", "short", "Call me");
	});

	it("text: a language without passages gets punctuated words and a note", async () => {
		getPassage.mockResolvedValue(null);
		const round = await buildRound(
			params({ kind: "text", language: "hindi" }),
			ctx(),
		);
		expect(round.info.note).toMatch(/No passages in this language yet/);
		expect(words.getWords).toHaveBeenCalledWith(
			expect.objectContaining({ punctuation: true, count: 40 }),
		);
	});

	it("splits multi-word entries and drops blanks", async () => {
		words.getWords.mockResolvedValueOnce(["two words", "", "  ", "one"]);
		const round = await buildRound(params({}), ctx(), 4);
		expect(round.words).toEqual(["two", "words", "one"]);
	});

	it("never gives an empty test", async () => {
		words.list = [];
		words.getWords
			.mockResolvedValueOnce([])
			.mockResolvedValueOnce(["fallback", "words"]);
		const round = await buildRound(params({}), ctx(), 2);
		expect(round.words).toEqual(["fallback", "words"]);
		expect(words.getWords).toHaveBeenLastCalledWith({
			language: "english",
			punctuation: false,
			numbers: false,
			count: 2,
		});
	});
});

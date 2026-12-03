import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

let reader: typeof import("./word-reader");
const WORDS = ["the", "be", "to", "of", "and", "a", "in", "that"];

const ok = (words: unknown) =>
	new Response(JSON.stringify({ words }), { status: 200 });

beforeEach(async () => {
	// A fresh module each time: the word list cache starts empty.
	vi.resetModules();
	reader = await import("./word-reader");
});

afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

describe("loadWordList", () => {
	it("loads the language's file once and trims blanks", async () => {
		const fetch = vi.fn(async () => ok([" the ", "", "be", "  "]));
		vi.stubGlobal("fetch", fetch);
		expect(await reader.loadWordList("english")).toEqual(["the", "be"]);
		expect(await reader.loadWordList("english")).toEqual(["the", "be"]);
		expect(fetch).toHaveBeenCalledTimes(1);
		expect(fetch).toHaveBeenCalledWith(
			expect.stringMatching(/^\/static\/.+\.json$/),
		);
	});

	it("is empty when the file can't load, and tries again next time", async () => {
		const fetch = vi
			.fn()
			.mockResolvedValueOnce(new Response("", { status: 404 }))
			.mockResolvedValueOnce(ok(WORDS));
		vi.stubGlobal("fetch", fetch);
		expect(await reader.loadWordList("english")).toEqual([]);
		expect(await reader.loadWordList("english")).toEqual(WORDS);
	});
});

describe("getWords", () => {
	it("samples without repeats until the list runs out", async () => {
		vi.stubGlobal(
			"fetch",
			vi.fn(async () => ok(WORDS)),
		);
		const words = await reader.getWords({
			language: "english",
			punctuation: false,
			numbers: false,
			count: WORDS.length,
		});
		expect([...words].sort()).toEqual([...WORDS].sort());
	});

	it("wraps round for long tests", async () => {
		vi.stubGlobal(
			"fetch",
			vi.fn(async () => ok(WORDS)),
		);
		const words = await reader.getWords({
			language: "english",
			punctuation: false,
			numbers: false,
			count: 20,
		});
		expect(words).toHaveLength(20);
		for (const w of words) expect(WORDS).toContain(w);
	});

	it("always gives at least something to type", async () => {
		vi.stubGlobal(
			"fetch",
			vi.fn(async () => ok([])),
		);
		expect(
			await reader.getWords({
				language: "english",
				punctuation: false,
				numbers: false,
				count: 10,
			}),
		).toEqual(["ready", "set", "type"]);
	});
});

describe("decorate", () => {
	it("leaves words alone for a plain test", () => {
		expect(
			reader.decorate(WORDS, { punctuation: false, numbers: false }),
		).toEqual(WORDS);
	});

	it("adds punctuation marks and numbers when asked", () => {
		const out = reader.decorate(Array(500).fill("word"), {
			punctuation: true,
			numbers: true,
		});
		expect(out.some((w) => /^word[.,!?;:]$/.test(w))).toBe(true);
		expect(out.some((w) => /^\d+[.,!?;:]?$/.test(w))).toBe(true);
		for (const w of out) expect(w).toMatch(/^(word|\d+)[.,!?;:]?$/);
	});
});

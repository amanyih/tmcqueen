import {
	DRILL_WORDS,
	punctuate,
	rowLetters,
	withNumbers,
	wordsFromLetters,
	wordsWithKeys,
} from "@/features/practice/engine/drills";
import {
	buildModel,
	type Focus,
	focusOf,
	type SmartModel,
	smartWords,
} from "@/features/practice/engine/smart-words";
import { mergeMaps, type StatMap } from "@/features/practice/lib/key-stat-maps";
import { languageInfo } from "@/features/shared/languages";
import { decorate } from "@/lib/word-reader";
import type { PageResult } from "./store";
import type { TestPrefs } from "./test-prefs";
import { loadWords } from "./words";

export type Round = {
	words: string[];
	/** Keys this round works on (adaptive focus, drill keys). */
	keys: string[];
	/** Why the round isn't exactly what was asked, when it isn't. */
	note?: string;
	/** Timed rounds: more words when the caret nears the end. */
	more?: () => Promise<string[]>;
};

/**
 * The typist's key history in a language, from what they typed with the
 * extension (pages and popup tests). Phase 3 adds the account's history.
 */
export function modelFrom(results: PageResult[]): SmartModel {
	let keys: StatMap = {};
	let bigrams: StatMap = {};
	for (const r of results) {
		keys = mergeMaps(keys, r.keyStats ?? {});
		bigrams = mergeMaps(bigrams, r.bigramStats ?? {});
	}
	return buildModel(keys, bigrams);
}

const lower = (words: string[]) => words.map((w) => w.toLocaleLowerCase());

/** Enough words that fast typists rarely reach the end before a refill. */
const firstCount = (p: TestPrefs) =>
	p.mode === "time" ? Math.min(300, Math.max(60, p.subMode * 3)) : p.subMode;

export async function buildRound(
	p: TestPrefs,
	model: SmartModel,
	recent: string[] = [],
): Promise<Round> {
	const pool = await loadWords(p.language);
	const words = pool.length ? pool : "ready set type".split(" ");
	const sample = (n: number) =>
		Array.from(
			{ length: n },
			() => words[Math.floor(Math.random() * Math.min(words.length, 10_000))],
		);

	if (p.kind === "test") {
		const more = async () => decorate(sample(50), p);
		return {
			words: decorate(sample(firstCount(p)), p),
			keys: [],
			more: p.mode === "time" ? more : undefined,
		};
	}

	if (p.kind === "adaptive") {
		const base = lower(words);
		const pick = (n: number) =>
			decorate(smartWords(base, model, n, Math.random, recent), p);
		const focus: Focus = focusOf(model);
		return {
			words: pick(firstCount(p)),
			keys: focus.keys,
			note: focus.keys.length
				? undefined
				: "Adaptive learns your weak keys as you type. Until then, words are plain.",
			more: p.mode === "time" ? async () => pick(50) : undefined,
		};
	}

	const base = lower(words);
	const layout = languageInfo(p.language).layout;
	switch (p.drill) {
		case "home":
		case "top":
		case "bottom": {
			if (!layout) {
				return {
					words: smartWords(base.slice(0, 1000), model, DRILL_WORDS),
					keys: [],
					note: "Row drills need a Latin-script keyboard; here are your weak keys instead.",
				};
			}
			const letters = rowLetters(layout, p.drill);
			return {
				words: wordsFromLetters(base, letters, DRILL_WORDS),
				keys: [...letters],
			};
		}
		case "numbers":
			return {
				words: withNumbers(smartWords(base, model, DRILL_WORDS)),
				keys: [],
			};
		case "punctuation":
			return {
				words: punctuate(smartWords(base, model, DRILL_WORDS)),
				keys: [],
			};
		default: {
			const focus = focusOf(model, 5, 0);
			if (!focus.keys.length) {
				return {
					words: smartWords(base, model, DRILL_WORDS),
					keys: [],
					note: "No weak keys yet: a few more tests and this drill finds them.",
				};
			}
			return {
				words: wordsWithKeys(base, focus.keys, DRILL_WORDS),
				keys: focus.keys,
			};
		}
	}
}

/** A drill on exactly these keys (from a result's "keys to watch"). */
export async function keysRound(
	language: string,
	keys: string[],
): Promise<Round> {
	const base = lower(await loadWords(language));
	return { words: wordsWithKeys(base, keys, DRILL_WORDS), keys };
}

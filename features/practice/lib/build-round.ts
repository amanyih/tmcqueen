import { languageInfo } from "@/features/shared/languages";
import { getPassage } from "@/lib/text-reader";
import { decorate, getWords, loadWordList } from "@/lib/word-reader";
import {
	DRILL_WORDS,
	punctuate,
	rowLetters,
	withCapitals,
	withNumbers,
	wordsFromLetters,
	wordsWithKeys,
} from "../engine/drills";
import {
	LESSON_WORDS,
	type LessonState,
	lessonWords,
	letterOrder,
} from "../engine/lessons";
import {
	type Focus,
	focusOf,
	type SmartModel,
	smartWords,
} from "../engine/smart-words";
import { fetchDaily } from "../hooks/use-daily";
import type { PracticeParams } from "../search-params";
import { customWords, readCustomText } from "./custom-text";

/** What the coaching rail shows about the current round. */
export type RoundInfo = {
	focus?: Focus;
	passage?: { title: string; author: string };
	lesson?: { letters: string[]; newest?: string; next?: string };
	/** Letters the drill targets. */
	drillKeys?: string[];
	/** The drill couldn't run as asked (e.g. no layout for this script). */
	note?: string;
	/** kind = daily: which day's challenge is on screen. */
	daily?: { id: string; date: string };
};

export type Round = { words: string[]; info: RoundInfo };

export type RoundContext = {
	getModel: () => SmartModel;
	getLesson: () => LessonState;
	/** Recently shown words, so adaptive rounds don't repeat them. */
	recent: string[];
	previousPassage?: string;
};

/** Enough words that fast typists rarely reach the end before a refill. */
export const initialWordCount = (params: PracticeParams) =>
	params.mode === "time"
		? Math.min(300, Math.max(60, params.subMode * 3))
		: params.subMode;

const orderCache = new Map<string, string[]>();
export async function lessonOrder(language: string) {
	let order = orderCache.get(language);
	if (!order) {
		order = letterOrder(await loadWordList(language));
		orderCache.set(language, order);
	}
	return order;
}

const lower = (pool: string[]) => pool.map((w) => w.toLocaleLowerCase());

/**
 * The words for the next round of a practice kind. Whatever a generator
 * returns, the test gets a usable text: words are split on whitespace, empty
 * entries dropped, and an empty round falls back to ordinary words.
 */
export async function buildRound(
	params: PracticeParams,
	ctx: RoundContext,
	count = initialWordCount(params),
): Promise<Round> {
	const round = await generateRound(params, ctx, count);
	const words = round.words
		.filter((w): w is string => typeof w === "string")
		.flatMap((w) => w.split(/\s+/))
		.filter(Boolean);
	if (words.length) return { ...round, words };
	return {
		words: await getWords({
			language: params.language,
			punctuation: false,
			numbers: false,
			count,
		}),
		info: round.info,
	};
}

async function generateRound(
	params: PracticeParams,
	ctx: RoundContext,
	count: number,
): Promise<Round> {
	const { language } = params;
	switch (params.kind) {
		case "free":
			return {
				words: await getWords({
					language,
					punctuation: params.punctuation,
					numbers: params.numbers,
					count,
				}),
				info: {},
			};

		case "adaptive": {
			const pool = lower(await loadWordList(language));
			const model = ctx.getModel();
			const words = smartWords(pool, model, count, Math.random, ctx.recent);
			return {
				words: decorate(words, params),
				info: { focus: focusOf(model) },
			};
		}

		case "drill": {
			const pool = lower(await loadWordList(language));
			const layout = languageInfo(language).layout;
			let words: string[];
			const info: RoundInfo = {};
			switch (params.drill) {
				case "home":
				case "top":
				case "bottom":
					if (layout) {
						const letters = rowLetters(layout, params.drill);
						words = wordsFromLetters(pool, letters, DRILL_WORDS);
						info.drillKeys = [...letters];
					} else {
						words = pool.slice(0, 1000);
						words = smartWords(words, ctx.getModel(), DRILL_WORDS);
						info.note =
							"Row drills need a Latin-script keyboard; here are your weak keys instead.";
					}
					break;
				case "keys": {
					const keys = Array.from(params.keys);
					words = wordsWithKeys(pool, keys, DRILL_WORDS);
					info.drillKeys = keys;
					if (!keys.length) info.note = "Pick the keys to drill.";
					break;
				}
				case "numbers":
					words = withNumbers(smartWords(pool, ctx.getModel(), DRILL_WORDS));
					break;
				case "punctuation":
					words = punctuate(smartWords(pool, ctx.getModel(), DRILL_WORDS));
					break;
				case "caps":
					words = withCapitals(smartWords(pool, ctx.getModel(), DRILL_WORDS));
					break;
				default: {
					const focus = focusOf(ctx.getModel(), 5, 0);
					if (focus.keys.length) {
						words = wordsWithKeys(pool, focus.keys, DRILL_WORDS);
						info.drillKeys = focus.keys;
					} else {
						words = smartWords(pool, ctx.getModel(), DRILL_WORDS);
						info.note =
							"No weak keys yet: a few more tests and this drill finds them.";
					}
				}
			}
			return { words, info };
		}

		case "lesson": {
			const pool = lower(await loadWordList(language));
			const order = await lessonOrder(language);
			const { unlocked } = ctx.getLesson();
			const letters = order.slice(0, Math.min(unlocked, order.length));
			const newest = unlocked > 6 ? letters.at(-1) : undefined;
			return {
				words: lessonWords(pool, letters, newest, LESSON_WORDS),
				info: { lesson: { letters, newest, next: order[unlocked] } },
			};
		}

		case "daily": {
			try {
				const daily = await fetchDaily(language);
				return {
					words: daily.text.split(" "),
					info: { daily: { id: daily.id, date: daily.date } },
				};
			} catch {
				return {
					words: await getWords({
						language,
						punctuation: false,
						numbers: false,
						count: 30,
					}),
					info: {
						note: "Couldn't load today's challenge; here's a regular test instead.",
					},
				};
			}
		}

		case "custom": {
			const words = customWords(readCustomText());
			if (words.length) return { words, info: {} };
			return {
				words:
					"paste your own text with edit text above and practice it here".split(
						" ",
					),
				info: {
					note: "Paste your own text with Edit text: a book passage, notes, anything.",
				},
			};
		}

		case "text": {
			const passage = await getPassage(
				language,
				params.passage,
				ctx.previousPassage,
			);
			if (!passage) {
				return {
					words: await getWords({
						language,
						punctuation: true,
						numbers: false,
						count: 40,
					}),
					info: {
						note: "No passages in this language yet: here are real words with punctuation.",
					},
				};
			}
			return {
				words: passage.words,
				info: { passage: { title: passage.title, author: passage.author } },
			};
		}
	}
}

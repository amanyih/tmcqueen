import type { WordType } from "@/types";
import type { Keystroke } from "./typing-engine";

/**
 * Practice test scoring.
 *
 * Definitions (all speeds use the standard 5 characters = 1 word):
 * - **WPM** (net): characters of correctly typed words plus correct spaces,
 *   per minute. A partially typed final word counts if it's correct so far.
 * - **Raw**: every character keystroke, per minute — including ones later
 *   corrected.
 * - **Accuracy**: correct keystrokes ÷ all keystrokes, so fixed mistakes still
 *   count against you.
 * - **Consistency**: how steady the per-second raw speed was:
 *   100 × (1 − tanh(cv + cv³/3 + cv⁵/5)), cv = coefficient of variation.
 * - **Burst**: the fastest single correctly-typed word.
 */
export type PracticeMetrics = {
	wpm: number;
	rawWpm: number;
	accuracy: number;
	consistency: number;
	burst: number;
	durationMs: number;
	chars: {
		/** Correct characters left in the final text. */
		correct: number;
		/** Mistakes left in the final text. */
		incorrect: number;
		/** Mistakes that were typed and then fixed with backspace. */
		corrected: number;
		/** Every character keystroke. */
		keystrokes: number;
	};
	words: { correct: number; incorrect: number };
	/** One point per second of the test. */
	series: SecondSample[];
	worstKeys: KeyStat[];
	/** Every key attempted, for the keyboard heatmap. */
	keys: KeyStat[];
	slowestWords: WordSpeed[];
	/** Milliseconds between consecutive keystrokes. */
	keySpacing: number[];
};

export type SecondSample = {
	second: number;
	/** Net speed so far. */
	wpm: number;
	/** Speed within this second. */
	raw: number;
	errors: number;
};

export type KeyStat = {
	key: string;
	attempts: number;
	misses: number;
	/** Share of attempts that were wrong, 0–1. */
	rate: number;
	/** The wrong character typed most often instead. */
	typedAs: string | null;
};

export type WordSpeed = { word: string; wpm: number };

type Input = {
	/** Words reached in the test (spaces included, as in the engine). */
	words: WordType[];
	keystrokes: Keystroke[];
	startedAt: number;
	durationMs: number;
};

const MIN_PER_MS = 1 / 60_000;

export function computeMetrics({
	words,
	keystrokes: all,
	startedAt,
	durationMs,
}: Input): PracticeMetrics {
	const duration = Math.max(durationMs, 1);
	const keystrokes = all.filter((k) => k.t <= startedAt + duration);
	const minutes = duration * MIN_PER_MS;

	// ---- final text
	let netChars = 0;
	let finalCorrect = 0;
	let finalIncorrect = 0;
	let correctWords = 0;
	let incorrectWords = 0;
	const lastReached = lastAttemptedIndex(words);

	words.forEach((word, index) => {
		const attempted = word.letters.filter((l) => l.status !== "pending");
		const right = attempted.filter((l) => l.status === "correct").length;
		finalCorrect += right;
		finalIncorrect += attempted.length - right;
		if (attempted.length === 0) return;

		if (isSpace(word)) {
			if (right === 1) netChars += 1;
			return;
		}
		const clean = right === attempted.length;
		const complete = attempted.length === word.letters.length;
		if (clean && (complete || index === lastReached)) netChars += right;
		if (clean && complete) correctWords++;
		// An unfinished but correct final word is neither right nor wrong yet.
		else if (!clean || index !== lastReached) incorrectWords++;
	});

	// ---- keystrokes
	const correctKeys = keystrokes.filter((k) => k.correct).length;
	const wrongKeys = keystrokes.length - correctKeys;
	const series = perSecond(keystrokes, startedAt, duration);
	const speeds = wordSpeeds(words, keystrokes);
	const keys = keyStats(keystrokes);

	return {
		wpm: round(netChars / 5 / minutes),
		rawWpm: round(keystrokes.length / 5 / minutes),
		accuracy: keystrokes.length
			? round((correctKeys / keystrokes.length) * 100)
			: 0,
		consistency: round(consistency(steadySeconds(series, duration))),
		burst: round(Math.max(0, ...speeds.map((s) => s.wpm))),
		durationMs: duration,
		chars: {
			correct: finalCorrect,
			incorrect: finalIncorrect,
			corrected: Math.max(0, wrongKeys - finalIncorrect),
			keystrokes: keystrokes.length,
		},
		words: { correct: correctWords, incorrect: incorrectWords },
		series,
		worstKeys: keys
			.filter((k) => k.misses > 0)
			.sort((a, b) => b.rate - a.rate || b.misses - a.misses)
			.slice(0, 5),
		keys,
		slowestWords: [...speeds]
			.sort((a, b) => a.wpm - b.wpm)
			.slice(0, 3)
			.map((s) => ({ ...s, wpm: round(s.wpm) })),
		keySpacing: keystrokes.slice(1).map((k, i) => k.t - keystrokes[i].t),
	};
}

/** Per-second raw speed, cumulative net speed and error count. */
export function perSecond(
	keystrokes: Keystroke[],
	startedAt: number,
	durationMs: number,
): SecondSample[] {
	const seconds = Math.max(1, Math.ceil(durationMs / 1000));
	const typed = new Array<number>(seconds).fill(0);
	const errors = new Array<number>(seconds).fill(0);
	for (const k of keystrokes) {
		const i = Math.min(seconds - 1, Math.floor((k.t - startedAt) / 1000));
		typed[i]++;
		if (!k.correct) errors[i]++;
	}

	let correctSoFar = 0;
	return typed.map((count, i) => {
		const length = Math.min(1000, durationMs - i * 1000);
		const elapsed = Math.min((i + 1) * 1000, durationMs);
		correctSoFar += count - errors[i];
		return {
			second: i + 1,
			wpm: round(correctSoFar / 5 / (elapsed * MIN_PER_MS)),
			raw: round(count / 5 / (Math.max(length, 1) * MIN_PER_MS)),
			errors: errors[i],
		};
	});
}

/** Raw speeds of whole seconds (a short trailing fragment is too noisy). */
function steadySeconds(series: SecondSample[], durationMs: number) {
	const remainder = durationMs % 1000;
	const trimmed =
		remainder > 0 && remainder < 500 ? series.slice(0, -1) : series;
	return trimmed.map((s) => s.raw);
}

export function consistency(values: number[]): number {
	if (values.length === 0) return 0;
	if (values.length === 1) return 100;
	const mean = values.reduce((a, b) => a + b, 0) / values.length;
	if (mean === 0) return 0;
	const variance =
		values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length;
	const cv = Math.sqrt(variance) / mean;
	return 100 * (1 - Math.tanh(cv + cv ** 3 / 3 + cv ** 5 / 5));
}

/**
 * Speed of each correctly typed word, timed from the keystroke before it
 * (usually the space) to its last letter. The very first word has no
 * preceding keystroke, so it's timed from its own first letter.
 */
function wordSpeeds(words: WordType[], keystrokes: Keystroke[]): WordSpeed[] {
	const byWord = new Map<number, number[]>();
	keystrokes.forEach((k, i) => {
		const list = byWord.get(k.word) ?? [];
		list.push(i);
		byWord.set(k.word, list);
	});

	const speeds: WordSpeed[] = [];
	for (const [index, positions] of byWord) {
		const word = words[index];
		if (!word || isSpace(word)) continue;
		const clean = word.letters.every((l) => l.status === "correct");
		if (!clean || word.letters.length < 2) continue;

		const first = positions[0];
		const last = keystrokes[positions[positions.length - 1]];
		const before = first > 0 ? keystrokes[first - 1] : null;
		const chars = before ? word.letters.length : word.letters.length - 1;
		const dt = last.t - (before?.t ?? keystrokes[first].t);
		if (dt <= 0 || chars <= 0) continue;
		speeds.push({
			word: word.letters.map((l) => l.char).join(""),
			wpm: chars / 5 / (dt * MIN_PER_MS),
		});
	}
	return speeds;
}

function keyStats(keystrokes: Keystroke[]): KeyStat[] {
	const stats = new Map<
		string,
		{ attempts: number; misses: number; typed: Map<string, number> }
	>();
	for (const k of keystrokes) {
		if (k.expected === " ") continue;
		const key = k.expected.toLowerCase();
		const entry = stats.get(key) ?? {
			attempts: 0,
			misses: 0,
			typed: new Map(),
		};
		entry.attempts++;
		if (!k.correct) {
			entry.misses++;
			entry.typed.set(k.typed, (entry.typed.get(k.typed) ?? 0) + 1);
		}
		stats.set(key, entry);
	}
	return [...stats].map(([key, s]) => ({
		key,
		attempts: s.attempts,
		misses: s.misses,
		rate: round(s.misses / s.attempts),
		typedAs: [...s.typed].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
	}));
}

function lastAttemptedIndex(words: WordType[]) {
	for (let i = words.length - 1; i >= 0; i--) {
		if (words[i].letters.some((l) => l.status !== "pending")) return i;
	}
	return -1;
}

function isSpace(word: WordType) {
	return word.letters.length === 1 && word.letters[0].char === " ";
}

function round(value: number) {
	return Number.isFinite(value) ? Math.round(value * 100) / 100 : 0;
}

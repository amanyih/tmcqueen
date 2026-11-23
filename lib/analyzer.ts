import type { AnalysisType, WordType } from "@/types";

export type KeystrokeSample = { t: number; correct: boolean };

/**
 * Scores a typing attempt. Only letters the user actually reached count
 * (pending letters are ignored), so time-mode tests with unreached words are
 * scored fairly.
 */
export function analyzer(
	words: WordType[],
	durationMs: number,
	testType = "time",
	keystrokes: KeystrokeSample[] = [],
): AnalysisType {
	let correctCharacters = 0;
	let attemptedCharacters = 0;
	let correctWords = 0;
	let incorrectWords = 0;

	for (const word of words) {
		const attempted = word.letters.filter((l) => l.status !== "pending");
		attemptedCharacters += attempted.length;
		correctCharacters += attempted.filter((l) => l.status === "correct").length;

		if (isSpace(word) || attempted.length === 0) continue;
		if (word.letters.every((l) => l.status === "correct")) correctWords++;
		else incorrectWords++;
	}

	const minutes = Math.max(durationMs, 1) / 1000 / 60;
	const rawWpm = attemptedCharacters / 5 / minutes;
	const wpm = correctCharacters / 5 / minutes;
	const accuracy =
		attemptedCharacters === 0
			? 0
			: (correctCharacters / attemptedCharacters) * 100;

	return {
		testType,
		timeTaken: durationMs,
		wpm: round(wpm),
		rawWpm: round(rawWpm),
		accuracy: round(accuracy),
		consistency: round(consistency(keystrokes)),
		correctCharacters,
		incorrectCharacters: attemptedCharacters - correctCharacters,
		correctWords,
		incorrectWords,
		totalWords: correctWords + incorrectWords,
		totalCharacters: attemptedCharacters,
	};
}

/**
 * Consistency (0-100) of typing speed across one-second buckets:
 * 100 × (1 − coefficient of variation), clamped. A steady typist scores near
 * 100; bursts and pauses lower it.
 */
export function consistency(keystrokes: KeystrokeSample[]): number {
	if (keystrokes.length < 2) return keystrokes.length === 1 ? 100 : 0;
	const start = keystrokes[0].t;
	const end = keystrokes[keystrokes.length - 1].t;
	const buckets = new Array(Math.floor((end - start) / 1000) + 1).fill(0);
	for (const k of keystrokes) buckets[Math.floor((k.t - start) / 1000)]++;
	if (buckets.length < 2) return 100;

	const mean = buckets.reduce((a, b) => a + b, 0) / buckets.length;
	const variance =
		buckets.reduce((a, b) => a + (b - mean) ** 2, 0) / buckets.length;
	const cv = Math.sqrt(variance) / mean;
	return Math.min(100, Math.max(0, 100 * (1 - cv)));
}

/** Milliseconds between consecutive keystrokes. */
export function keySpacing(keystrokes: KeystrokeSample[]): number[] {
	return keystrokes.slice(1).map((k, i) => k.t - keystrokes[i].t);
}

function isSpace(word: WordType) {
	return word.letters.length === 1 && word.letters[0].char === " ";
}

function round(value: number) {
	return Number.isFinite(value) ? Number(value.toFixed(2)) : 0;
}

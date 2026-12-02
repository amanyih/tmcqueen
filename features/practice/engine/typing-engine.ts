import { parseText } from "@/lib/utils";
import type { WordType } from "@/types";

/** One character keystroke: what the text expected and what was typed. */
export type Keystroke = {
	t: number;
	correct: boolean;
	expected: string;
	typed: string;
	/** Index into `words` (spaces are words too). */
	word: number;
	/** Position of the letter within its word. */
	index: number;
	/**
	 * Ms since the previous keystroke, for timing keys. Null for the first
	 * keystroke and for any key pressed after a mistake or a correction, whose
	 * gap includes noticing and fixing it rather than reaching for the key.
	 */
	latency: number | null;
	/** Physical key (`KeyboardEvent.code`), when known. */
	code?: string;
};

export type EngineState = {
	/** Words interleaved with single-space "words" (see parseText). */
	words: WordType[];
	wordIndex: number;
	letterIndex: number;
	startedAt: number | null;
	finishedAt: number | null;
	keystrokes: Keystroke[];
	/** Timestamps of backspaces that removed a character. */
	backspaces: number[];
	/**
	 * Stop on errors (races): a wrong key is recorded as a mistake but the
	 * caret stays until the right key is pressed, so the text is always right.
	 */
	strict: boolean;
	/** Timed tests: keys pressed this long after the first are ignored. */
	limitMs: number | null;
};

export function createEngine(
	text: string[],
	{
		strict = false,
		limitMs = null,
	}: { strict?: boolean; limitMs?: number | null } = {},
): EngineState {
	return {
		words: parseText(text),
		wordIndex: 0,
		letterIndex: 0,
		startedAt: null,
		finishedAt: null,
		keystrokes: [],
		backspaces: [],
		strict,
		limitMs,
	};
}

export function appendWords(state: EngineState, text: string[]): EngineState {
	if (text.length === 0) return state;
	const separator: WordType = {
		letters: [{ char: " ", status: "pending" }],
		completed: false,
	};
	return {
		...state,
		words: [...state.words, separator, ...parseText(text)],
	};
}

function updateLetter(
	words: WordType[],
	wordIndex: number,
	letterIndex: number,
	patch: Partial<WordType["letters"][number]>,
): WordType[] {
	const next = words.slice();
	const word = next[wordIndex];
	const letters = word.letters.slice();
	letters[letterIndex] = { ...letters[letterIndex], ...patch };
	next[wordIndex] = { ...word, letters };
	return next;
}

/** Whether the time limit of a timed test has passed at `now`. */
export function pastLimit(state: EngineState, now: number) {
	return (
		state.limitMs !== null &&
		state.startedAt !== null &&
		now - state.startedAt >= state.limitMs
	);
}

export function typeChar(
	state: EngineState,
	char: string,
	at: number,
	code?: string,
): EngineState {
	if (state.finishedAt !== null) return state;
	const word = state.words[state.wordIndex];
	const letter = word?.letters[state.letterIndex];
	if (!letter) return state;
	const previous = state.keystrokes[state.keystrokes.length - 1];
	// Event times can arrive a hair out of order; time never runs backwards.
	const now = previous ? Math.max(at, previous.t) : at;
	// A key pressed after time ran out doesn't count, even if the timer
	// hasn't noticed yet.
	if (pastLimit(state, now)) return state;
	const lastBackspace = state.backspaces[state.backspaces.length - 1];
	const clean =
		previous?.correct === true &&
		(lastBackspace === undefined || lastBackspace < previous.t);
	const stroke = (correct: boolean): Keystroke => ({
		t: now,
		correct,
		expected: letter.char,
		typed: char,
		word: state.wordIndex,
		index: state.letterIndex,
		latency: previous && clean ? now - previous.t : null,
		...(code ? { code } : {}),
	});

	const correct = letter.char === char;
	if (state.strict && !correct) {
		return {
			...state,
			words: updateLetter(state.words, state.wordIndex, state.letterIndex, {
				status: "incorrect",
				typed: char,
			}),
			startedAt: state.startedAt ?? now,
			keystrokes: [...state.keystrokes, stroke(correct)],
		};
	}
	const words = updateLetter(state.words, state.wordIndex, state.letterIndex, {
		status: correct ? "correct" : "incorrect",
		typed: char,
	});

	const lastLetter = state.letterIndex + 1 >= word.letters.length;
	const wordIndex = lastLetter ? state.wordIndex + 1 : state.wordIndex;
	const letterIndex = lastLetter ? 0 : state.letterIndex + 1;
	const done = wordIndex >= words.length;

	return {
		...state,
		words,
		wordIndex: done ? state.wordIndex : wordIndex,
		letterIndex: done ? state.letterIndex + 1 : letterIndex,
		startedAt: state.startedAt ?? now,
		finishedAt: done ? now : null,
		keystrokes: [...state.keystrokes, stroke(correct)],
		backspaces: state.backspaces,
	};
}

export function backspace(state: EngineState, now = Date.now()): EngineState {
	if (state.finishedAt !== null || pastLimit(state, now)) return state;
	let { wordIndex, letterIndex } = state;
	if (letterIndex > 0) {
		letterIndex -= 1;
	} else if (wordIndex > 0) {
		wordIndex -= 1;
		letterIndex = state.words[wordIndex].letters.length - 1;
	} else {
		return state;
	}
	return {
		...state,
		words: updateLetter(state.words, wordIndex, letterIndex, {
			status: "pending",
			typed: undefined,
		}),
		wordIndex,
		letterIndex,
		backspaces: [...state.backspaces, now],
	};
}

/**
 * Ctrl/Alt+Backspace: delete back to the start of the current word, or the
 * whole previous word (and the space after it) when already at a word start.
 */
export function deleteWord(state: EngineState, now = Date.now()): EngineState {
	if (state.finishedAt !== null || pastLimit(state, now)) return state;
	let { wordIndex, letterIndex } = state;
	let words = state.words;
	const reset = (wi: number, upTo: number) => {
		for (let li = 0; li < upTo; li++) {
			words = updateLetter(words, wi, li, {
				status: "pending",
				typed: undefined,
			});
		}
	};

	if (letterIndex === 0) {
		if (wordIndex === 0) return state;
		wordIndex -= 1;
		if (isSpace(words[wordIndex])) {
			reset(wordIndex, 1);
			if (wordIndex === 0) {
				return {
					...state,
					words,
					wordIndex,
					letterIndex: 0,
					backspaces: [...state.backspaces, now],
				};
			}
			wordIndex -= 1;
		}
		letterIndex = words[wordIndex].letters.length;
	}
	reset(wordIndex, letterIndex);
	return {
		...state,
		words,
		wordIndex,
		letterIndex: 0,
		backspaces: [...state.backspaces, now],
	};
}

/** Number of real (non-space) words fully typed so far. */
export function completedWordCount(state: EngineState): number {
	let count = 0;
	const limit =
		state.finishedAt !== null ? state.words.length : state.wordIndex;
	for (let i = 0; i < limit; i++) {
		if (!isSpace(state.words[i])) count++;
	}
	return count;
}

export function totalWordCount(state: EngineState): number {
	return state.words.filter((word) => !isSpace(word)).length;
}

/** Words touched so far (up to and including the caret's word). */
export function attemptedWords(state: EngineState): WordType[] {
	return state.words.slice(0, state.wordIndex + 1);
}

/** Number of characters before the caret (progress through the text). */
export function caretPosition(state: EngineState): number {
	if (state.finishedAt !== null) {
		return state.words.reduce((sum, word) => sum + word.letters.length, 0);
	}
	let position = state.letterIndex;
	for (let i = 0; i < state.wordIndex; i++) {
		position += state.words[i].letters.length;
	}
	return position;
}

/** The words of the test as strings (spaces excluded). */
export function sourceWords(state: EngineState): string[] {
	return state.words
		.filter((word) => !isSpace(word))
		.map((word) => word.letters.map((letter) => letter.char).join(""));
}

/** The text the user actually typed, in order. */
export function typedText(state: EngineState): string {
	return state.words
		.flatMap((word) => word.letters.map((letter) => letter.typed ?? ""))
		.join("");
}

function isSpace(word: WordType | undefined) {
	return word?.letters.length === 1 && word.letters[0].char === " ";
}

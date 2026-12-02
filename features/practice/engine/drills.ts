import { LAYOUTS, type LayoutId } from "@/features/shared/keyboard/layouts";

/**
 * Drills: short sets of real words aimed at one thing.
 */
export type DrillKind =
	| "weak"
	| "home"
	| "top"
	| "bottom"
	| "keys"
	| "numbers"
	| "punctuation"
	| "caps";

export const DRILLS: {
	id: DrillKind;
	label: string;
	hint: string;
	/** Row drills need a keyboard layout (Latin-script languages). */
	needsLayout?: boolean;
}[] = [
	{
		id: "weak",
		label: "Weak keys",
		hint: "Words packed with your weakest letters",
	},
	{
		id: "home",
		label: "Home row",
		hint: "Words typed from the home row",
		needsLayout: true,
	},
	{
		id: "top",
		label: "Top row",
		hint: "Words that live on the top row",
		needsLayout: true,
	},
	{
		id: "bottom",
		label: "Bottom row",
		hint: "Words heavy on the bottom row",
		needsLayout: true,
	},
	{ id: "keys", label: "Pick keys", hint: "Words with the keys you choose" },
	{ id: "numbers", label: "Numbers", hint: "Real words mixed with numbers" },
	{
		id: "punctuation",
		label: "Punctuation",
		hint: "Sentences with commas, stops and quotes",
	},
	{ id: "caps", label: "Capitals", hint: "Shift practice: capitalised words" },
];

export const DRILL_WORDS = 30;

const ROW_INDEX = { top: 1, home: 2, bottom: 3 } as const;

/** Letters (no symbols) on a row of the layout. */
export function rowLetters(layout: LayoutId, row: "home" | "top" | "bottom") {
	return new Set(
		Array.from(LAYOUTS[layout].rows[ROW_INDEX[row]]).filter((c) =>
			/\p{L}/u.test(c),
		),
	);
}

/** Random picks without the same word twice in a row. */
function pickFrom(list: string[], count: number, random: () => number) {
	const out: string[] = [];
	if (list.length === 0) return out;
	for (let i = 0; i < count; i++) {
		let word = list[Math.floor(random() * list.length)];
		for (let retry = 0; retry < 4 && word === out[i - 1]; retry++) {
			word = list[Math.floor(random() * list.length)];
		}
		out.push(word);
	}
	return out;
}

/**
 * Words made mostly of `letters`: all-in words when there are enough, else
 * the words with the highest share of them (bottom row is short on vowels).
 */
export function wordsFromLetters(
	pool: string[],
	letters: Set<string>,
	count: number,
	random: () => number = Math.random,
) {
	const scored = pool
		.map((word) => {
			const chars = Array.from(word.toLowerCase());
			const inside = chars.filter((c) => letters.has(c)).length;
			return { word, share: inside / chars.length };
		})
		.filter((w) => w.share > 0);
	const full = scored.filter((w) => w.share === 1 && w.word.length > 1);
	const list =
		full.length >= 20
			? full
			: scored.sort((a, b) => b.share - a.share).slice(0, 150);
	// None of these letters in the language's words: ordinary words instead.
	return pickFrom(list.length ? list.map((w) => w.word) : pool, count, random);
}

/** Words containing any of `keys`, topped up with ordinary words. */
export function wordsWithKeys(
	pool: string[],
	keys: string[],
	count: number,
	random: () => number = Math.random,
) {
	const lower = keys.map((k) => k.toLowerCase()).filter(Boolean);
	const matching = pool.filter((w) =>
		lower.some((k) => w.toLowerCase().includes(k)),
	);
	return pickFrom(matching.length >= 10 ? matching : pool, count, random);
}

const capitalise = (w: string) =>
	w ? w[0].toLocaleUpperCase() + w.slice(1) : w;

const MARKS = [",", ".", ".", ";", ":", "!", "?"];

/** Turns plain words into short punctuated sentences. */
export function punctuate(words: string[], random: () => number = Math.random) {
	let sentenceStart = true;
	return words.map((word, i) => {
		let out = sentenceStart ? capitalise(word) : word;
		sentenceStart = false;
		const last = i === words.length - 1;
		if (last) return `${out}.`;
		const r = random();
		if (r < 0.08) out = `"${out}"`;
		else if (r < 0.12) out = `(${out})`;
		if (random() < 0.3) {
			const mark = MARKS[Math.floor(random() * MARKS.length)];
			out += mark;
			sentenceStart = mark !== "," && mark !== ";" && mark !== ":";
		}
		return out;
	});
}

export function withNumbers(
	words: string[],
	random: () => number = Math.random,
) {
	return words.map((w) => {
		const r = random();
		if (r < 0.25) return String(Math.floor(random() * 1000));
		if (r < 0.35) return `${Math.floor(random() * 100)}%`;
		if (r < 0.4) return String(1900 + Math.floor(random() * 130));
		return w;
	});
}

export function withCapitals(
	words: string[],
	random: () => number = Math.random,
) {
	return words.map((w) => {
		const r = random();
		if (r < 0.5) return capitalise(w);
		if (r < 0.55 && w.length <= 5) return w.toLocaleUpperCase();
		return w;
	});
}

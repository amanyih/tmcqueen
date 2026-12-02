import type { KeyStat } from "./metrics";

/**
 * Lessons: start with a language's six most common letters and unlock the
 * next one once every unlocked letter is comfortable — fast enough and
 * accurate enough over its recent presses. Unlike drills of random letter
 * strings, every lesson is made of real words using only unlocked letters.
 */

export type LessonKeys = Record<
	string,
	[speed: number, accuracy: number, presses: number]
>;
export type LessonState = { unlocked: number; keys: LessonKeys };

export const START_LETTERS = 6;
/** Per-key speed target, in wpm (60 000 / ms-per-key / 5). */
export const TARGET_WPM = 35;
export const TARGET_ACCURACY = 0.95;
/** A letter needs this many presses before it can count as learned. */
export const MIN_PRESSES = 15;
/** Each test moves a letter's averages by up to this share. */
const WINDOW = 30;

export const LESSON_WORDS = 25;

export const newLesson = (): LessonState => ({
	unlocked: START_LETTERS,
	keys: {},
});

/**
 * A lesson as stored (in this browser or on the account), repaired: a
 * damaged or hand-edited value never breaks the lesson, it just loses the
 * entries that make no sense.
 */
export function cleanLesson(value: unknown): LessonState {
	if (!value || typeof value !== "object") return newLesson();
	const { unlocked, keys } = value as Partial<LessonState>;
	const out = newLesson();
	if (typeof unlocked === "number" && Number.isFinite(unlocked)) {
		out.unlocked = Math.max(START_LETTERS, Math.min(200, Math.floor(unlocked)));
	}
	if (keys && typeof keys === "object") {
		for (const [key, stat] of Object.entries(keys)) {
			if (!Array.isArray(stat) || key.length === 0) continue;
			const [speed, accuracy, presses] = stat.map(Number);
			if (![speed, accuracy, presses].every(Number.isFinite)) continue;
			out.keys[key.toLowerCase()] = [
				Math.max(0, Math.min(400, speed)),
				Math.max(0, Math.min(1, accuracy)),
				Math.max(0, Math.floor(presses)),
			];
		}
	}
	return out;
}

/** Letters by how often they appear in the language's common words. */
export function letterOrder(words: string[], limit = 3000): string[] {
	const counts = new Map<string, number>();
	words.slice(0, limit).forEach((word, rank) => {
		const weight = 1 / Math.sqrt(1 + rank / 100);
		for (const ch of Array.from(word.toLowerCase())) {
			if (!/\p{L}/u.test(ch)) continue;
			counts.set(ch, (counts.get(ch) ?? 0) + weight);
		}
	});
	return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([l]) => l);
}

/** ms between keys → wpm for that key. */
export const keyWpm = (latencyMs: number) => 12_000 / Math.max(latencyMs, 1);

/**
 * Folds one test's per-key results into the lesson and unlocks the next
 * letter when every unlocked letter is ready. Returns the new state and the
 * letter just unlocked, if any.
 */
export function updateLesson(
	state: LessonState,
	order: string[],
	results: KeyStat[],
): { state: LessonState; unlockedLetter: string | null } {
	const keys: LessonKeys = { ...state.keys };
	for (const r of results) {
		const key = r.key.toLowerCase();
		if (!order.includes(key) || r.attempts === 0) continue;
		const accuracy = 1 - r.misses / r.attempts;
		const speed = r.avgLatency ? keyWpm(r.avgLatency) : null;
		const prev = keys[key];
		const share = prev ? Math.min(1, r.attempts / WINDOW) : 1;
		const mix = (old: number, next: number) => old + (next - old) * share;
		keys[key] = [
			round(
				prev ? (speed === null ? prev[0] : mix(prev[0], speed)) : (speed ?? 0),
			),
			round(prev ? mix(prev[1], accuracy) : accuracy, 3),
			(prev?.[2] ?? 0) + r.attempts,
		];
	}
	let unlocked = state.unlocked;
	let unlockedLetter: string | null = null;
	const active = order.slice(0, unlocked);
	if (unlocked < order.length && active.every((l) => isComfortable(keys[l]))) {
		unlockedLetter = order[unlocked];
		unlocked += 1;
	}
	return { state: { unlocked, keys }, unlockedLetter };
}

export function isComfortable(stat: LessonKeys[string] | undefined) {
	return (
		!!stat &&
		stat[2] >= MIN_PRESSES &&
		stat[0] >= TARGET_WPM &&
		stat[1] >= TARGET_ACCURACY
	);
}

/** 0–1: how close a letter is to comfortable (for progress bars). */
export function comfort(stat: LessonKeys[string] | undefined) {
	if (!stat) return 0;
	return Math.min(
		Math.min(1, stat[0] / TARGET_WPM),
		Math.min(1, stat[1] / TARGET_ACCURACY),
		Math.min(1, stat[2] / MIN_PRESSES),
	);
}

/**
 * Real words using only `letters`, half of them with the newest letter
 * (`focus`). Short alphabets fall back to words with one locked letter, then
 * to plain common words.
 */
export function lessonWords(
	pool: string[],
	letters: string[],
	focus: string | undefined,
	count: number,
	random: () => number = Math.random,
): string[] {
	const set = new Set(letters);
	const locked = (w: string) =>
		Array.from(w.toLowerCase()).filter((c) => !set.has(c)).length;
	let candidates = pool.filter((w) => w.length > 1 && locked(w) === 0);
	if (candidates.length < 15) {
		candidates = pool.filter((w) => w.length > 1 && locked(w) <= 1);
	}
	if (candidates.length < 5) candidates = pool.slice(0, 200);
	const withFocus = focus
		? candidates.filter((w) => w.toLowerCase().includes(focus))
		: [];
	const pick = (list: string[]) => list[Math.floor(random() * list.length)];
	const out: string[] = [];
	for (let i = 0; i < count; i++) {
		let word = "";
		for (let attempt = 0; attempt < 4; attempt++) {
			word =
				withFocus.length && random() < 0.5 ? pick(withFocus) : pick(candidates);
			if (word !== out[out.length - 1]) break;
		}
		out.push(word);
	}
	return out;
}

function round(n: number, digits = 1) {
	const f = 10 ** digits;
	return Math.round(n * f) / f;
}

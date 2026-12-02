import type { StatMap } from "../lib/key-stat-maps";

/**
 * Adaptive practice: real words, chosen to work your weak spots.
 *
 * 1. Every key (and letter pair) gets a weakness score
 *      w = 0.6 · errorRate / median(errorRate) + 0.4 · latency / median(latency)
 *    pulled toward 1 by confidence n / (n + 20), so a key seen a few times
 *    can't dominate. 1 means "as good as your typical key".
 * 2. A word scores half the mean weakness of its letters plus half its
 *    weakest letter, plus half of its weakest letter pair's excess (each
 *    capped at 6 so one key can't take over the text).
 * 3. Words are drawn from the language's frequency list with probability
 *    ∝ frequency weight · score^β. β grows from 0 (a new typist gets plain
 *    random words) to 2.5 after ~500 keystrokes of history. A quarter of the
 *    words stay plain random so the text reads naturally, and recent words
 *    don't repeat.
 */

export type SmartModel = {
	keys: Map<string, number>;
	bigrams: Map<string, number>;
	keystrokes: number;
};

export type Focus = { keys: string[]; bigrams: string[] };

const ERROR_FLOOR = 0.01;
const MAX_BETA = 2.5;
const FULL_CONFIDENCE_KEYSTROKES = 500;
const RANDOM_SHARE = 0.25;
const NO_REPEAT = 40;
const MAX_WEAKNESS = 6;

function median(values: number[]) {
	if (!values.length) return 0;
	const sorted = [...values].sort((a, b) => a - b);
	const mid = Math.floor(sorted.length / 2);
	return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

const count = (n: unknown) =>
	typeof n === "number" && Number.isFinite(n) && n > 0 ? n : 0;

/**
 * Cleans a stat map before scoring: "A" and "a" are one key (their counts
 * are added), and anything impossible from a damaged store (non-numbers,
 * negatives, more misses than presses) is clamped rather than trusted.
 */
export function cleanStats(map: StatMap): StatMap {
	const out: StatMap = {};
	if (!map || typeof map !== "object") return out;
	for (const [rawKey, entry] of Object.entries(map)) {
		if (!Array.isArray(entry) || !rawKey) continue;
		const key = rawKey.toLowerCase();
		const attempts = Math.floor(count(entry[0]));
		if (attempts === 0) continue;
		const misses = Math.min(attempts, Math.floor(count(entry[1])));
		const latencyCount = Math.min(
			attempts - misses,
			Math.floor(count(entry[3])),
		);
		const latencySum = latencyCount ? count(entry[2]) : 0;
		const cur = out[key] ?? [0, 0, 0, 0];
		out[key] = [
			cur[0] + attempts,
			cur[1] + misses,
			cur[2] + latencySum,
			cur[3] + latencyCount,
		];
	}
	return out;
}

/** Weakness per entry (same formula as the API's /stats/me/weakness). */
export function weaknessScores(
	map: StatMap,
	minAttempts = 1,
): Map<string, { score: number; attempts: number }> {
	const rows = Object.entries(cleanStats(map))
		.map(([key, [attempts, misses, latencySum, latencyCount]]) => ({
			key,
			attempts,
			misses,
			latency:
				latencyCount && latencySum > 0 ? latencySum / latencyCount : null,
		}))
		.filter((r) => r.attempts >= minAttempts);
	const medError = median(rows.map((r) => r.misses / r.attempts)) + ERROR_FLOOR;
	const medLatency = median(
		rows.filter((r) => r.latency !== null).map((r) => r.latency as number),
	);
	const out = new Map<string, { score: number; attempts: number }>();
	for (const r of rows) {
		const errorPart = (r.misses / r.attempts + ERROR_FLOOR) / medError;
		const speedPart =
			r.latency !== null && medLatency > 0 ? r.latency / medLatency : 1;
		const raw = 0.6 * errorPart + 0.4 * speedPart;
		const confidence = r.attempts / (r.attempts + 20);
		const score = 1 + confidence * (raw - 1);
		if (Number.isFinite(score)) {
			out.set(r.key, { score: Math.max(0.05, score), attempts: r.attempts });
		}
	}
	return out;
}

/** Only letters drive word choice; spaces and punctuation are skipped. */
const isLetter = (key: string) => /^\p{L}+$/u.test(key);

export function buildModel(
	keyStats: StatMap,
	bigramStats: StatMap,
): SmartModel {
	const keys = new Map<string, number>();
	let keystrokes = 0;
	for (const [key, { score }] of weaknessScores(keyStats)) {
		if (isLetter(key)) keys.set(key, score);
	}
	for (const [, [attempts]] of Object.entries(cleanStats(keyStats)))
		keystrokes += attempts;
	const bigrams = new Map<string, number>();
	for (const [pair, { score }] of weaknessScores(bigramStats, 3)) {
		if (isLetter(pair) && Array.from(pair).length === 2)
			bigrams.set(pair, score);
	}
	return { keys, bigrams, keystrokes };
}

export const emptyModel = (): SmartModel => ({
	keys: new Map(),
	bigrams: new Map(),
	keystrokes: 0,
});

/** How strongly to lean on the model, from 0 (no data) to 2.5. */
export function beta(keystrokes: number) {
	return MAX_BETA * Math.min(1, keystrokes / FULL_CONFIDENCE_KEYSTROKES);
}

export function wordScore(word: string, model: SmartModel) {
	const letters = Array.from(word.toLowerCase());
	if (!letters.length) return 1;
	let sum = 0;
	let worstKey = 1;
	for (const l of letters) {
		const w = Math.min(MAX_WEAKNESS, model.keys.get(l) ?? 1);
		sum += w;
		if (w > worstKey) worstKey = w;
	}
	let worstPair = 1;
	for (let i = 1; i < letters.length; i++) {
		const w = model.bigrams.get(letters[i - 1] + letters[i]);
		if (w !== undefined && w > worstPair) worstPair = Math.min(MAX_WEAKNESS, w);
	}
	// Half the average, half the weakest letter: a long word with one weak
	// letter still counts as practice for it.
	return 0.5 * (sum / letters.length) + 0.5 * worstKey + 0.5 * (worstPair - 1);
}

/** The keys and letter pairs this round targets (clearly weaker than usual). */
export function focusOf(model: SmartModel, keys = 3, bigrams = 2): Focus {
	if (beta(model.keystrokes) === 0) return { keys: [], bigrams: [] };
	const pick = (map: Map<string, number>, n: number) =>
		[...map.entries()]
			.filter(([, w]) => w > 1.1)
			.sort((a, b) => b[1] - a[1])
			.slice(0, n)
			.map(([k]) => k);
	return {
		keys: pick(model.keys, keys),
		bigrams: pick(model.bigrams, bigrams),
	};
}

/** Common words are preferred over rare ones, gently. */
const frequencyWeight = (rank: number) => 1 / Math.sqrt(1 + rank / 200);

/**
 * `count` words from `pool` (ordered most frequent first), biased toward the
 * weak spots in `model`.
 */
export function smartWords(
	pool: string[],
	model: SmartModel,
	count: number,
	random: () => number = Math.random,
	recent: string[] = [],
): string[] {
	if (!pool.length) return [];
	let b = beta(model.keystrokes);
	const weights = pool.map((word, rank) => {
		const w = frequencyWeight(rank) * wordScore(word, model) ** b;
		return Number.isFinite(w) && w > 0 ? w : 0;
	});
	const cumulative: number[] = [];
	let total = 0;
	for (const w of weights) {
		total += w;
		cumulative.push(total);
	}
	// Nothing usable to weigh by: plain random words, never an empty test.
	if (!(total > 0) || !Number.isFinite(total)) b = 0;
	const plainPool = Math.min(pool.length, 1000);
	const weighted = () => {
		const target = random() * total;
		let lo = 0;
		let hi = cumulative.length - 1;
		while (lo < hi) {
			const mid = (lo + hi) >> 1;
			if (cumulative[mid] < target) lo = mid + 1;
			else hi = mid;
		}
		return pool[lo];
	};
	const plain = () => pool[Math.floor(random() * plainPool)];

	const window = recent.slice(-NO_REPEAT);
	const out: string[] = [];
	for (let i = 0; i < count; i++) {
		let word = "";
		for (let attempt = 0; attempt < 6; attempt++) {
			word = random() < RANDOM_SHARE || b === 0 ? plain() : weighted();
			if (!window.includes(word)) break;
		}
		out.push(word);
		window.push(word);
		if (window.length > NO_REPEAT) window.shift();
	}
	return out;
}

import type {
	BigramStat,
	FingerStat,
	KeyStat,
	PracticeMetrics,
} from "@/features/practice/engine/metrics";
import { MAX_KEY_LATENCY } from "@/features/practice/engine/metrics";
import { FINGERS, keyMap } from "@/features/shared/keyboard/layouts";
import { languageInfo } from "@/features/shared/languages";

type Counts = Record<string, [number, number, number, number]>;

/** A saved result as GET /result/:id returns it. */
export type ResultDetail = {
	id: string;
	kind: string;
	wpm: number;
	rawWpm: number;
	accuracy: number;
	consistency: number;
	burst: number;
	duration: number;
	mode: "TIME" | "WORDS";
	submode: number;
	testLanguage: string;
	punctuation: boolean;
	numbers: boolean;
	charactersTotal: number;
	charStats: PracticeMetrics["chars"] | null;
	wpmSeries: number[];
	rawSeries: number[];
	errorSeries: number[];
	keySpacing: number[];
	keyStats: Counts | null;
	bigramStats: Counts | null;
	createdAt: string;
};

const avg = (sum: number, n: number) => (n ? Math.round(sum / n) : null);

/**
 * Rebuilds lap-report metrics from what a result stores. Per-word speeds and
 * mix-ups aren't saved, so those stay empty.
 */
export function metricsFromResult(r: ResultDetail): PracticeMetrics {
	const keys: KeyStat[] = Object.entries(r.keyStats ?? {}).map(
		([key, [attempts, misses, latencySum, latencyCount]]) => ({
			key,
			attempts,
			misses,
			rate: attempts ? misses / attempts : 0,
			typedAs: null,
			latencySum,
			latencyCount,
			avgLatency: avg(latencySum, latencyCount),
		}),
	);
	const bigrams: BigramStat[] = Object.entries(r.bigramStats ?? {}).map(
		([bigram, [attempts, misses, latencySum, latencyCount]]) => ({
			bigram,
			attempts,
			misses,
			latencySum,
			latencyCount,
			avgLatency: avg(latencySum, latencyCount),
		}),
	);

	const layout = languageInfo(r.testLanguage).layout;
	const map = layout ? keyMap(layout) : null;
	const fingerSums = new Map<
		string,
		{ a: number; m: number; s: number; n: number }
	>();
	const hands = { left: 0, right: 0, leftMisses: 0, rightMisses: 0 };
	if (map) {
		for (const k of keys) {
			const pos = map.get(k.key.toLowerCase());
			if (!pos) continue;
			const f = fingerSums.get(pos.finger) ?? { a: 0, m: 0, s: 0, n: 0 };
			f.a += k.attempts;
			f.m += k.misses;
			f.s += k.latencySum;
			f.n += k.latencyCount;
			fingerSums.set(pos.finger, f);
			if (pos.hand === "left") {
				hands.left += k.attempts;
				hands.leftMisses += k.misses;
			} else {
				hands.right += k.attempts;
				hands.rightMisses += k.misses;
			}
		}
	}
	const fingers: FingerStat[] = FINGERS.flatMap((finger) => {
		const f = fingerSums.get(finger);
		return f
			? [{ finger, attempts: f.a, misses: f.m, avgLatency: avg(f.s, f.n) }]
			: [];
	});

	const gaps = r.keySpacing.filter((g) => g > 0);
	const timed = gaps.filter((g) => g <= MAX_KEY_LATENCY);
	const mean = timed.reduce((s, g) => s + g, 0) / (timed.length || 1);
	const spread = Math.sqrt(
		timed.reduce((s, g) => s + (g - mean) ** 2, 0) / (timed.length || 1),
	);

	const chars = r.charStats ?? {
		correct: 0,
		incorrect: 0,
		corrected: 0,
		keystrokes: r.charactersTotal,
	};

	return {
		wpm: r.wpm,
		rawWpm: r.rawWpm,
		accuracy: r.accuracy,
		consistency: r.consistency,
		burst: r.burst,
		durationMs: r.duration,
		chars,
		words: { correct: 0, incorrect: 0 },
		series: r.wpmSeries.map((wpm, i) => ({
			second: i + 1,
			wpm,
			raw: r.rawSeries[i] ?? wpm,
			errors: r.errorSeries[i] ?? 0,
		})),
		worstKeys: keys
			.filter((k) => k.misses > 0)
			.sort((a, b) => b.rate - a.rate || b.misses - a.misses)
			.slice(0, 5),
		bigrams,
		slowestBigrams: bigrams
			.filter((b) => b.avgLatency !== null && b.attempts >= 2)
			.sort((a, b) => (b.avgLatency ?? 0) - (a.avgLatency ?? 0))
			.slice(0, 5),
		confusions: [],
		fingers,
		hands,
		rhythm: {
			latencyStdDev: Math.round(spread),
			longestPause: gaps.length ? Math.max(...gaps) : 0,
		},
		errorPositions: { start: 0, middle: 0, end: 0 },
		keys,
		slowestWords: [],
		keySpacing: r.keySpacing,
	};
}

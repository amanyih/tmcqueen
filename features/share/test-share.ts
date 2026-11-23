import { languageInfo } from "@/features/shared/languages";

/** What a practice share card shows (from a saved, shared result). */
export type SharedTest = {
	wpm: number;
	accuracy: number;
	raw?: number;
	consistency?: number;
	mode: "time" | "words";
	subMode: number;
	language: string;
	punctuation: boolean;
	numbers: boolean;
	name?: string;
	/** Fastest single word. */
	burst?: number;
	/** Test length in seconds. */
	seconds?: number;
	/** Correct, left wrong and fixed characters. */
	chars?: { correct: number; incorrect: number; fixed: number };
	/** Speed over the test (wpm), at most SERIES_POINTS points. */
	series?: number[];
	/** The keys missed most, up to five. */
	weakKeys?: string[];
	/** A new personal best for this test. */
	best?: boolean;
};

export const SERIES_POINTS = 40;

/** Averages a per-second series down to at most `points` values. */
export function downsample(values: number[], points = SERIES_POINTS) {
	if (values.length <= points) return values.map((v) => Math.round(v));
	const out: number[] = [];
	for (let i = 0; i < points; i++) {
		const from = Math.floor((i * values.length) / points);
		const to = Math.max(
			from + 1,
			Math.floor(((i + 1) * values.length) / points),
		);
		const slice = values.slice(from, to);
		out.push(Math.round(slice.reduce((a, b) => a + b, 0) / slice.length));
	}
	return out;
}

/** "30 seconds · English · punctuation". */
export function sharedTestLabel(t: SharedTest) {
	return [
		t.mode === "time"
			? t.subMode >= 60 && t.subMode % 60 === 0
				? `${t.subMode / 60} min`
				: `${t.subMode} seconds`
			: `${t.subMode} words`,
		languageInfo(t.language).name,
		t.punctuation && "punctuation",
		t.numbers && "numbers",
	]
		.filter(Boolean)
		.join(" · ");
}

/** The practice URL for the same test. */
export function sameTestHref(t: SharedTest) {
	const q = new URLSearchParams({
		mode: t.mode,
		subMode: String(t.subMode),
		language: t.language,
	});
	if (t.punctuation) q.set("punctuation", "true");
	if (t.numbers) q.set("numbers", "true");
	return `/typing/practice?${q}`;
}

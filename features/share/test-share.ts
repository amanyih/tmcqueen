import { languageInfo } from "@/features/shared/languages";

/** What a shared test result carries in its link (all public, nothing private). */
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

const num = (v: string | null, max: number) => {
	const n = Math.round(Number(v));
	return Number.isFinite(n) ? Math.min(max, Math.max(0, n)) : 0;
};

export function encodeSharedTest(t: SharedTest) {
	const q = new URLSearchParams({
		wpm: String(Math.round(t.wpm)),
		acc: String(Math.round(t.accuracy)),
		m: t.mode,
		s: String(t.subMode),
		l: t.language,
	});
	if (t.raw) q.set("raw", String(Math.round(t.raw)));
	if (t.consistency) q.set("con", String(Math.round(t.consistency)));
	if (t.punctuation) q.set("p", "1");
	if (t.numbers) q.set("n", "1");
	if (t.name) q.set("by", t.name.slice(0, 32));
	if (t.burst) q.set("b", String(Math.round(t.burst)));
	if (t.seconds) q.set("t", String(Math.round(t.seconds)));
	if (t.chars)
		q.set("c", [t.chars.correct, t.chars.incorrect, t.chars.fixed].join("."));
	if (t.series?.length) q.set("sp", downsample(t.series).join("."));
	if (t.weakKeys?.length)
		q.set(
			"wk",
			t.weakKeys
				.filter((k) => k.trim() && [...k].length === 1)
				.slice(0, 5)
				.join(""),
		);
	if (t.best) q.set("pb", "1");
	return q.toString();
}

export function decodeSharedTest(q: URLSearchParams): SharedTest {
	return {
		wpm: num(q.get("wpm"), 400),
		accuracy: num(q.get("acc"), 100),
		raw: num(q.get("raw"), 450) || undefined,
		consistency: num(q.get("con"), 100) || undefined,
		mode: q.get("m") === "words" ? "words" : "time",
		subMode: num(q.get("s"), 3600) || 30,
		language: languageInfo(q.get("l") ?? "english").id,
		punctuation: q.get("p") === "1",
		numbers: q.get("n") === "1",
		name: q.get("by")?.slice(0, 32) || undefined,
		burst: num(q.get("b"), 600) || undefined,
		seconds: num(q.get("t"), 3600) || undefined,
		chars: decodeChars(q.get("c")),
		series: decodeSeries(q.get("sp")),
		weakKeys: q.get("wk")
			? [...(q.get("wk") ?? "")].filter((k) => k.trim()).slice(0, 5)
			: undefined,
		best: q.get("pb") === "1",
	};
}

function decodeChars(v: string | null) {
	if (!v) return undefined;
	const [correct, incorrect, fixed] = v.split(".").map((n) => num(n, 100000));
	return { correct, incorrect: incorrect ?? 0, fixed: fixed ?? 0 };
}

function decodeSeries(v: string | null) {
	if (!v) return undefined;
	const points = v
		.split(".")
		.slice(0, SERIES_POINTS)
		.map((n) => num(n, 600));
	return points.length > 1 ? points : undefined;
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

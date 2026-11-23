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
};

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
	};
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

import { isLanguage, LANGUAGES } from "@/features/shared/languages";
import { DRILLS, type DrillKind } from "./engine/drills";
import type { ModeType, SubModeType } from "./types";

/** A language id from the registry (features/shared/languages.json). */
export type Language = string;

/** What kind of practice: Typing test (default), Adaptive, Drill, Lesson, Real text. */
export type PracticeKind =
	| "free"
	| "adaptive"
	| "drill"
	| "lesson"
	| "text"
	| "daily"
	| "custom";
export const PRACTICE_KINDS: PracticeKind[] = [
	"free",
	"adaptive",
	"drill",
	"lesson",
	"text",
	"daily",
	"custom",
];
export type PassageLength = "short" | "medium" | "long";
export const PASSAGE_LENGTHS: PassageLength[] = ["short", "medium", "long"];

export type PracticeParams = {
	kind: PracticeKind;
	/** Drill type (kind = drill). */
	drill: DrillKind;
	/** Letters to drill (drill = keys). */
	keys: string;
	/** Passage length (kind = text). */
	passage: PassageLength;
	mode: ModeType;
	subMode: SubModeType;
	language: Language;
	punctuation: boolean;
	numbers: boolean;
};

export const subModesByMode: Record<ModeType, SubModeType[]> = {
	time: [15, 30, 60, 120],
	words: [25, 50, 100],
};

/** Custom lengths allowed beyond the presets (matches the API). */
export const subModeRange: Record<ModeType, { min: number; max: number }> = {
	time: { min: 5, max: 3600 },
	words: { min: 5, max: 1000 },
};

export function isValidSubMode(mode: ModeType, value: number) {
	const { min, max } = subModeRange[mode];
	return Number.isInteger(value) && value >= min && value <= max;
}

/** "30 seconds", "5 minutes", "2m 30s", "250 words". */
export function formatLength(mode: ModeType, value: number) {
	if (mode === "words") return `${value} words`;
	if (value < 60) return `${value} seconds`;
	const minutes = Math.floor(value / 60);
	const seconds = value % 60;
	if (!seconds) return `${minutes} minute${minutes === 1 ? "" : "s"}`;
	return `${minutes}m ${seconds}s`;
}

export const defaultSubMode: Record<ModeType, SubModeType> = {
	time: 30,
	words: 25,
};

export const languages: { value: Language; label: string }[] = LANGUAGES.map(
	(l) => ({ value: l.id, label: l.name }),
);

export const practiceDefaults: PracticeParams = {
	kind: "free",
	drill: "weak",
	keys: "",
	passage: "medium",
	mode: "time",
	subMode: defaultSubMode.time,
	language: "english",
	punctuation: false,
	numbers: false,
};

type Readable = { get(name: string): string | null };

/** Up to 8 distinct letters, lowercase. */
export function cleanKeys(raw: string) {
	return [
		...new Set(Array.from(raw.toLowerCase()).filter((c) => /\p{L}/u.test(c))),
	]
		.slice(0, 8)
		.join("");
}

/** Does this kind use the time/words length setting? */
export const usesLength = (kind: PracticeKind) =>
	kind === "free" || kind === "adaptive";

/** Parses URL search params into valid practice settings. */
export function parsePracticeParams(search: Readable): PracticeParams {
	const mode: ModeType = search.get("mode") === "words" ? "words" : "time";
	const subModeRaw = Number.parseInt(search.get("subMode") ?? "", 10);
	const subMode = isValidSubMode(mode, subModeRaw)
		? subModeRaw
		: defaultSubMode[mode];
	const requested = search.get("language");
	const language = isLanguage(requested)
		? requested
		: practiceDefaults.language;

	const kind = search.get("kind") as PracticeKind;
	const drill = search.get("drill") as DrillKind;
	const passage = search.get("passage") as PassageLength;
	return {
		kind: PRACTICE_KINDS.includes(kind) ? kind : practiceDefaults.kind,
		drill: DRILLS.some((d) => d.id === drill) ? drill : practiceDefaults.drill,
		keys: cleanKeys(search.get("keys") ?? ""),
		passage: PASSAGE_LENGTHS.includes(passage)
			? passage
			: practiceDefaults.passage,
		mode,
		subMode,
		language,
		punctuation: search.get("punctuation") === "true",
		numbers: search.get("numbers") === "true",
	};
}

/**
 * Merges a partial update into the current settings. Switching mode resets the
 * sub-mode to that mode's default unless one is given.
 */
export function mergePracticeParams(
	current: PracticeParams,
	update: Partial<PracticeParams>,
): PracticeParams {
	const next = { ...current, ...update };
	if (update.mode && update.mode !== current.mode && !update.subMode) {
		next.subMode = defaultSubMode[next.mode];
	}
	if (!isValidSubMode(next.mode, next.subMode)) {
		next.subMode = defaultSubMode[next.mode];
	}
	return next;
}

/** Serialises settings to a query string, omitting defaults. */
export function serializePracticeParams(params: PracticeParams): string {
	const query = new URLSearchParams();
	if (params.kind !== practiceDefaults.kind) query.set("kind", params.kind);
	if (params.kind === "drill") {
		if (params.drill !== practiceDefaults.drill)
			query.set("drill", params.drill);
		if (params.drill === "keys" && params.keys) query.set("keys", params.keys);
	}
	if (params.kind === "text" && params.passage !== practiceDefaults.passage) {
		query.set("passage", params.passage);
	}
	if (params.mode !== practiceDefaults.mode) query.set("mode", params.mode);
	if (params.subMode !== defaultSubMode[params.mode]) {
		query.set("subMode", String(params.subMode));
	}
	if (params.language !== practiceDefaults.language) {
		query.set("language", params.language);
	}
	if (params.punctuation) query.set("punctuation", "true");
	if (params.numbers) query.set("numbers", "true");
	return query.toString();
}

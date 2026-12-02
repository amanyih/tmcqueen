/**
 * The popup test's setup. Kept apart from rounds.ts so the page script,
 * which reads settings, never pulls in word lists.
 */

/** The popup's practice kinds, named as on the site. */
export type Kind = "test" | "adaptive" | "drill";
export type Drill =
	| "weak"
	| "home"
	| "top"
	| "bottom"
	| "numbers"
	| "punctuation";

export type TestPrefs = {
	kind: Kind;
	mode: "time" | "words";
	subMode: number;
	language: string;
	drill: Drill;
	punctuation: boolean;
	numbers: boolean;
};

export const DEFAULT_TEST: TestPrefs = {
	kind: "test",
	mode: "time",
	subMode: 30,
	language: "english",
	drill: "weak",
	punctuation: false,
	numbers: false,
};

export const LENGTHS = {
	time: [15, 30, 60, 120],
	words: [25, 50, 100],
} as const;

export const DRILLS: { id: Drill; label: string }[] = [
	{ id: "weak", label: "Weak keys" },
	{ id: "home", label: "Home row" },
	{ id: "top", label: "Top row" },
	{ id: "bottom", label: "Bottom row" },
	{ id: "numbers", label: "Numbers" },
	{ id: "punctuation", label: "Punctuation" },
];

import { Crosshair, Flag, type LucideIcon, Sigma, Zap } from "lucide-react";
import { languageInfo } from "@/features/shared/languages";

export type WinRule = "SCORE" | "FIRST_PAST_POST" | "PRECISION" | "SPEED";

export const WIN_RULES: Record<
	WinRule,
	{ label: string; short: string; explain: string; icon: LucideIcon }
> = {
	SCORE: {
		label: "Balanced score",
		short: "Score",
		explain:
			"Net wpm × accuracy². Speed counts, but every mistake costs more than it saves.",
		icon: Sigma,
	},
	FIRST_PAST_POST: {
		label: "First past the post",
		short: "First across",
		explain:
			"First to finish wins, if their accuracy reaches the minimum. Anyone below it ranks after the rest.",
		icon: Flag,
	},
	PRECISION: {
		label: "Precision",
		short: "Precision",
		explain: "Highest accuracy wins; speed only breaks ties.",
		icon: Crosshair,
	},
	SPEED: {
		label: "Pure speed",
		short: "Speed",
		explain: "Highest net wpm wins; accuracy only breaks ties.",
		icon: Zap,
	},
};

export const RULE_ORDER: WinRule[] = [
	"SCORE",
	"FIRST_PAST_POST",
	"PRECISION",
	"SPEED",
];

export type RaceTemplate = {
	id: string;
	name: string;
	blurb: string;
	subMode: number;
	hasPunctuation: boolean;
	hasNumbers: boolean;
	winRule: WinRule;
	minAccuracy: number;
};

/** One-click setups (mirrors hudson/src/race/race-templates.ts). */
export const RACE_TEMPLATES: RaceTemplate[] = [
	{
		id: "classic",
		name: "Classic",
		blurb: "The standard race",
		subMode: 50,
		hasPunctuation: false,
		hasNumbers: false,
		winRule: "SCORE",
		minAccuracy: 90,
	},
	{
		id: "short-burst",
		name: "Short Burst",
		blurb: "Fifteen words, flat out",
		subMode: 15,
		hasPunctuation: false,
		hasNumbers: false,
		winRule: "SPEED",
		minAccuracy: 90,
	},
	{
		id: "photo-finish",
		name: "Photo Finish",
		blurb: "First across at 95%+",
		subMode: 30,
		hasPunctuation: false,
		hasNumbers: false,
		winRule: "FIRST_PAST_POST",
		minAccuracy: 95,
	},
	{
		id: "precision",
		name: "Precision",
		blurb: "Punctuation, accuracy wins",
		subMode: 50,
		hasPunctuation: true,
		hasNumbers: false,
		winRule: "PRECISION",
		minAccuracy: 90,
	},
	{
		id: "number-rush",
		name: "Number Rush",
		blurb: "Words mixed with numbers",
		subMode: 40,
		hasPunctuation: false,
		hasNumbers: true,
		winRule: "SCORE",
		minAccuracy: 90,
	},
	{
		id: "endurance",
		name: "Endurance Test",
		blurb: "Two hundred words",
		subMode: 200,
		hasPunctuation: false,
		hasNumbers: false,
		winRule: "SCORE",
		minAccuracy: 90,
	},
];

export const templateName = (id: string | null | undefined) =>
	id ? (RACE_TEMPLATES.find((t) => t.id === id)?.name ?? "Custom") : "Custom";

/** "50 words · English · punctuation". */
export function describeRace(race: {
	subMode: number;
	language: string;
	hasPunctuation: boolean;
	hasNumbers: boolean;
}) {
	return [
		`${race.subMode} words`,
		languageInfo(race.language).name,
		race.hasPunctuation && "punctuation",
		race.hasNumbers && "numbers",
	]
		.filter(Boolean)
		.join(" · ");
}

/** Level from XP (same curve as profiles). */
export function levelOf(xp: number) {
	let level = 1;
	let floor = 0;
	while (xp >= floor + level * 250) {
		floor += level * 250;
		level++;
	}
	return level;
}

export function ago(iso: string) {
	const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
	if (s < 60) return "just now";
	if (s < 3600) return `${Math.floor(s / 60)}m ago`;
	if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
	return `${Math.floor(s / 86400)}d ago`;
}

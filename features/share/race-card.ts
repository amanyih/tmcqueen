import { templateName, WIN_RULES, type WinRule } from "@/features/race/rules";
import { languageInfo } from "@/features/shared/languages";
import { hudsonServerUrl } from "@/lib/urls";

export type PublicRaceCard = {
	id: string;
	name: string;
	status: string;
	subMode: number;
	language: string;
	template: string | null;
	winRule: WinRule;
	host: string;
	racers: number;
	startedAt: string | null;
	podium: { rank: number; name: string; wpm: number; accuracy: number }[];
};

/**
 * The public summary of a race, for link previews (null if it's gone).
 * Always fresh: a lobby becomes a finished race in seconds, and a stale copy
 * would draw the invite card for a race that's over. The images themselves
 * are cached by URL (which carries the status) instead.
 */
export async function fetchRaceCard(
	id: string,
): Promise<PublicRaceCard | null> {
	try {
		const res = await fetch(`${hudsonServerUrl()}/race/${id}/card`, {
			cache: "no-store",
		});
		if (!res.ok) return null;
		const body = (await res.json()) as { data: PublicRaceCard };
		return body.data;
	} catch {
		return null;
	}
}

/** "50 words · English · Classic · Balanced score" (each part once). */
export function raceSettings(card: PublicRaceCard) {
	const parts = [
		`${card.subMode} words`,
		languageInfo(card.language).name,
		templateName(card.template),
		WIN_RULES[card.winRule]?.label,
	].filter((p): p is string => !!p);
	return [...new Set(parts)].join(" · ");
}

/** "Nov 23, 2026" — when a finished race was run. */
export function racedOn(card: PublicRaceCard) {
	if (!card.startedAt) return null;
	return new Date(card.startedAt).toLocaleDateString("en-US", {
		month: "short",
		day: "numeric",
		year: "numeric",
		timeZone: "UTC",
	});
}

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
	podium: { rank: number; name: string; wpm: number; accuracy: number }[];
};

/** The public summary of a race, for link previews (null if it's gone). */
export async function fetchRaceCard(
	id: string,
): Promise<PublicRaceCard | null> {
	try {
		const res = await fetch(`${hudsonServerUrl()}/race/${id}/card`, {
			next: { revalidate: 15 },
		});
		if (!res.ok) return null;
		const body = (await res.json()) as { data: PublicRaceCard };
		return body.data;
	} catch {
		return null;
	}
}

/** "50 words · English · Classic · Balanced score". */
export function raceSettings(card: PublicRaceCard) {
	return [
		`${card.subMode} words`,
		languageInfo(card.language).name,
		templateName(card.template),
		WIN_RULES[card.winRule]?.label,
	]
		.filter(Boolean)
		.join(" · ");
}

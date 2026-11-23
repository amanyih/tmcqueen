import { ImageResponse } from "next/og";
import { CARD, RaceCard } from "@/features/share/cards";
import { cardFonts } from "@/features/share/fonts";
import { fetchRaceCard, raceSettings } from "@/features/share/race-card";

/** A race's share card: an invitation, or the podium once it's over. */
export async function GET(
	_request: Request,
	{ params }: { params: Promise<{ id: string }> },
) {
	const { id } = await params;
	const card = await fetchRaceCard(id);
	return new ImageResponse(
		<RaceCard
			name={card?.name ?? "Typing McQueen"}
			status={card?.status ?? "WAITING"}
			settings={card ? raceSettings(card) : "Live typing races"}
			host={card?.host ?? "Keys"}
			racers={card?.racers ?? 0}
			podium={card?.podium ?? []}
		/>,
		{
			...CARD,
			fonts: await cardFonts(),
			// Lobbies change as people join; finished races don't.
			headers: {
				"Cache-Control":
					card?.status === "FINISHED"
						? "public, max-age=86400"
						: "public, max-age=30",
			},
		},
	);
}

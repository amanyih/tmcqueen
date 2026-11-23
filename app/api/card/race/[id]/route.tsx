import { ImageResponse } from "next/og";
import { CARD, RaceCard } from "@/features/share/cards";
import { cardFonts } from "@/features/share/fonts";
import { qrDataUri, siteHost } from "@/features/share/qr";
import {
	fetchRaceCard,
	racedOn,
	raceSettings,
} from "@/features/share/race-card";
import { siteUrl } from "@/lib/urls";

/**
 * A race's share card: an invitation while the lobby is open (QR → the race),
 * or the results once it's over (QR → the site, to try it).
 */
export async function GET(
	_request: Request,
	{ params }: { params: Promise<{ id: string }> },
) {
	const { id } = await params;
	const card = await fetchRaceCard(id);
	const site = siteUrl();
	const over = card?.status === "FINISHED" || card?.status === "CANCELLED";
	const qr = await qrDataUri(
		over || !card ? site : `${site}/typing/race/${id}`,
	);
	return new ImageResponse(
		<RaceCard
			name={card?.name ?? "Typing McQueen"}
			status={card?.status ?? "WAITING"}
			settings={card ? raceSettings(card) : "Live typing races"}
			host={card?.host ?? "Keys"}
			racers={card?.racers ?? 0}
			racedOn={card ? racedOn(card) : null}
			podium={card?.podium ?? []}
			qr={qr}
			site={siteHost(site)}
		/>,
		{
			...CARD,
			fonts: await cardFonts(),
			// Lobbies change as people join; finished races don't.
			headers: {
				"Cache-Control": over ? "public, max-age=86400" : "public, max-age=30",
			},
		},
	);
}

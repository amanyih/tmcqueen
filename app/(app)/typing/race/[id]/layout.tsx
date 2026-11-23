import type { Metadata } from "next";
import { fetchRaceCard, raceSettings } from "@/features/share/race-card";

/** Titles and descriptions for shared race links (the image is opengraph-image). */
export async function generateMetadata({
	params,
}: {
	params: Promise<{ id: string }>;
}): Promise<Metadata> {
	const { id } = await params;
	const card = await fetchRaceCard(id);
	if (!card) return { title: "Race" };
	const winner = card.podium[0];
	const title =
		card.status === "FINISHED" && winner
			? `${winner.name} won ${card.name}`
			: `Join ${card.name}`;
	const description =
		card.status === "FINISHED" && winner
			? `${winner.wpm} wpm at ${winner.accuracy}% · ${raceSettings(card)}. Race on Keys, no account needed.`
			: `${card.host} is racing · ${raceSettings(card)} · ${card.racers} in. Join from the link, no account needed.`;
	const image = `/api/card/race/${id}`;
	return {
		title,
		description,
		openGraph: {
			title,
			description,
			images: [{ url: image, width: 1200, height: 630 }],
		},
		twitter: {
			card: "summary_large_image",
			title,
			description,
			images: [image],
		},
	};
}

export default function RaceLayout({
	children,
}: {
	children: React.ReactNode;
}) {
	return children;
}

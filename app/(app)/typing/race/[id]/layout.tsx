import type { Metadata } from "next";
import { raceCardImage } from "@/features/share/card-urls";
import { fetchRaceCard, raceSettings } from "@/features/share/race-card";
import { KeyboardNotice } from "@/features/shared/components/keyboard-notice";

/** Titles and descriptions for shared race links (image: /api/card/race/[id]). */
export async function generateMetadata({
	params,
}: {
	params: Promise<{ id: string }>;
}): Promise<Metadata> {
	const { id } = await params;
	const card = await fetchRaceCard(id);
	if (!card) return { title: "Race" };
	const winner = card.podium[0];
	const over = card.status === "FINISHED" || card.status === "CANCELLED";
	const top = card.podium
		.slice(0, 5)
		.map((p) => `${p.rank}. ${p.name} ${p.wpm} wpm`)
		.join(", ");
	const title = !over
		? `Join ${card.name}`
		: card.status === "CANCELLED"
			? `${card.name} (cancelled)`
			: winner
				? `${winner.name} won ${card.name}`
				: `${card.name}: race results`;
	const description = !over
		? `${card.host} is racing · ${raceSettings(card)} · ${card.racers} in. Join from the link, no account needed.`
		: `${top ? `${top}. ` : ""}${raceSettings(card)}. Try Keys yourself, no account needed.`;
	const image = raceCardImage(id, card.status);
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
	return (
		<>
			{children}
			<KeyboardNotice />
		</>
	);
}

"use client";

import { ShareDialog } from "@/features/share/share-dialog";
import { ordinal } from "../lib/standings";
import type { RaceState } from "../types";

/** Share a finished race: its results card and link. */
export function RaceShareDialog({
	race,
	meId,
	open,
	onOpenChange,
}: {
	race: RaceState;
	meId?: string;
	open: boolean;
	onOpenChange: (open: boolean) => void;
}) {
	const mine = race.results.find((r) => r.userId === meId);
	const origin = typeof window === "undefined" ? "" : window.location.origin;
	return (
		<ShareDialog
			open={open}
			onOpenChange={onOpenChange}
			title="Share your result"
			description="The link's preview shows the top five and a QR code to try Keys."
			shareUrl={`${origin}/typing/race/${race.id}`}
			imageUrl={`/api/card/race/${race.id}`}
			text={
				mine && mine.completionTime !== null
					? `I finished ${ordinal(mine.rank)} of ${race.results.length} in ${race.name} at ${Math.round(mine.wpm)} wpm.`
					: `${race.name} on Keys.`
			}
			target="race"
			raceId={race.id}
			fileName={`keys-race-${race.id.slice(0, 8)}.png`}
		/>
	);
}

/** "Nov 23, 3:40 PM" — when a race started. */
export function racedAt(race: RaceState) {
	const at = race.startTime ?? race.createdAt;
	return new Date(at).toLocaleString(undefined, {
		month: "short",
		day: "numeric",
		hour: "numeric",
		minute: "2-digit",
	});
}

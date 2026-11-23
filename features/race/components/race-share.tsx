"use client";

import { raceCardImage } from "@/features/share/card-urls";
import { ShareDialog } from "@/features/share/share-dialog";
import { ordinal } from "../lib/standings";
import type { RaceState } from "../types";

/**
 * Share a race: an open lobby's invite card (QR code to join), or a finished
 * race's results card (top five, QR code to try Keys).
 */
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
	const lobby = race.status === "WAITING";
	const live = race.status === "COUNTDOWN" || race.status === "RUNNING";
	const origin = typeof window === "undefined" ? "" : window.location.origin;
	return (
		<ShareDialog
			open={open}
			onOpenChange={onOpenChange}
			title={
				lobby
					? "Share the invite"
					: live
						? "Share the race"
						: "Share your result"
			}
			description={
				lobby
					? "Anyone with the link or the QR code can join, no account needed."
					: live
						? "Anyone with the link can watch it live."
						: "The link's preview shows the top five and a QR code to try Keys."
			}
			shareUrl={`${origin}/typing/race/${race.id}`}
			imageUrl={raceCardImage(race.id, race.status)}
			text={
				lobby
					? `Race me on Keys: ${race.name}. Join from the link, no account needed.`
					: live
						? `Watch ${race.name} live on Keys.`
						: mine && mine.completionTime !== null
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

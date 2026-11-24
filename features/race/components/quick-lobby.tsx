"use client";

import { Ghost, Play, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useServerCountdown } from "../hooks/use-race";
import { QUICK_RACE_SIZE } from "../lib/standings";
import type { RaceState } from "../types";
import { RacerAvatar } from "./racer-avatar";

/**
 * A quick race's lobby: no setup, it starts by itself. Shows the clock, who
 * is in, and that empty seats will be filled with ghosts.
 */
export function QuickLobby({
	race,
	meId,
	clockOffset,
	onStart,
}: {
	race: RaceState;
	meId: string | undefined;
	clockOffset: number;
	onStart: () => void;
}) {
	const left = useServerCountdown(race.quickStartAt ?? null, clockOffset);
	const seconds = left === null ? null : Math.ceil(left / 1000);
	const racers = race.participants.length;
	const ghosts = Math.max(0, QUICK_RACE_SIZE - racers);
	const isHost = race.host.id === meId;

	return (
		<section aria-label="Quick race" className="rounded-2xl border bg-card p-5">
			<div className="flex flex-wrap items-center gap-4">
				<div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
					<Zap className="h-6 w-6" />
				</div>
				<div className="min-w-0 flex-1">
					<p className="text-xs uppercase tracking-wider text-subtle">
						Quick race
					</p>
					<p
						className="font-mono text-2xl tabular-nums"
						aria-live="polite"
						aria-atomic
					>
						{seconds === null
							? "Starting soon"
							: seconds > 0
								? `Starts in ${seconds}s`
								: "Starting…"}
					</p>
				</div>
				{isHost && (
					<Button size="sm" onClick={onStart}>
						<Play className="mr-2 h-4 w-4" /> Start now
					</Button>
				)}
			</div>

			<div className="mt-4 flex flex-wrap items-center gap-2 border-t pt-4">
				{race.participants.map((racer) => (
					<span
						key={racer.id}
						className="inline-flex items-center gap-2 rounded-full border py-1 pr-3 pl-1 text-sm"
					>
						<RacerAvatar racer={racer} className="h-6 w-6" />
						{racer.id === meId ? "You" : racer.displayName}
					</span>
				))}
				{Array.from({ length: ghosts }, (_, i) => (
					<span
						key={i}
						className="inline-flex items-center gap-2 rounded-full border border-dashed py-1 pr-3 pl-2 text-sm text-muted-foreground"
					>
						<Ghost className="h-4 w-4" /> Ghost seat
					</span>
				))}
			</div>
			<p className="mt-3 text-xs text-muted-foreground">
				{ghosts > 0
					? "Seats nobody takes are filled with ghosts: replays of real runs by other typists, matched to your speed. Ghosts can't win and don't count as racers."
					: "Everyone types the same text. Anyone who joins before the start races too."}
			</p>
		</section>
	);
}

import { Flag, Sparkles, Target, Zap } from "lucide-react";
import type { ReactNode } from "react";
import type { RaceParticipant, RaceResultEntry } from "../types";
import { formatAccuracy } from "./race-results";
import { RacerAvatar } from "./racer-avatar";

type Award = {
	key: string;
	title: string;
	icon: ReactNode;
	racer: RaceResultEntry;
	detail: string;
};

function best<T>(rows: T[], by: (row: T) => number) {
	return rows.reduce<T | undefined>(
		(top, row) => (top === undefined || by(row) > by(top) ? row : top),
		undefined,
	);
}

/** Side prizes beyond the overall win: speed, accuracy, first over the line. */
export function raceAwards(
	results: RaceResultEntry[],
	participants: RaceParticipant[],
): Award[] {
	// Ghosts are ranked but don't take prizes.
	const finishers = results.filter(
		(r) => r.completionTime !== null && !r.ghost,
	);
	if (finishers.length < 2) return [];
	const awards: Award[] = [];
	const fastest = best(finishers, (r) => r.wpm);
	if (fastest)
		awards.push({
			key: "speed",
			title: "Top speed",
			icon: <Zap className="h-4 w-4" />,
			racer: fastest,
			detail: `${Math.round(fastest.wpm)} net wpm`,
		});
	const accurate = best(finishers, (r) => r.accuracy);
	if (accurate)
		awards.push({
			key: "accuracy",
			title: "Accuracy king",
			icon: <Target className="h-4 w-4" />,
			racer: accurate,
			detail: formatAccuracy(accurate.accuracy),
		});
	// Ghosts share the track but not the prizes.
	const firstOver = participants
		.filter((p) => !p.ghost && p.place !== null)
		.sort((a, b) => (a.place ?? 0) - (b.place ?? 0))[0];
	const firstResult = finishers.find((r) => r.userId === firstOver?.id);
	if (firstResult)
		awards.push({
			key: "first",
			title: "First over the line",
			icon: <Flag className="h-4 w-4" />,
			racer: firstResult,
			detail: `${((firstResult.completionTime ?? 0) / 1000).toFixed(1)}s`,
		});
	const spotless = finishers.filter((r) => r.mistakes === 0);
	if (spotless.length === 1)
		awards.push({
			key: "spotless",
			title: "Spotless",
			icon: <Sparkles className="h-4 w-4" />,
			racer: spotless[0],
			detail: "no mistakes",
		});
	return awards;
}

export function RaceAwards({
	results,
	participants,
	meId,
}: {
	results: RaceResultEntry[];
	participants: RaceParticipant[];
	meId?: string;
}) {
	const awards = raceAwards(results, participants);
	if (!awards.length) return null;
	return (
		<ul className="grid gap-2 sm:grid-cols-2" aria-label="Awards">
			{awards.map((award) => (
				<li
					key={award.key}
					className="flex items-center gap-3 rounded-xl border bg-card px-3 py-2.5 animate-pop-in"
				>
					<span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gold/15 text-gold">
						{award.icon}
					</span>
					<div className="min-w-0 flex-1">
						<p className="text-xs uppercase tracking-wider text-subtle">
							{award.title}
						</p>
						<p className="truncate text-sm font-medium">
							{award.racer.displayName}
							{award.racer.userId === meId && (
								<span className="ml-1 text-xs font-normal text-primary">
									you
								</span>
							)}
						</p>
					</div>
					<span className="font-mono text-xs text-muted-foreground">
						{award.detail}
					</span>
					<RacerAvatar racer={award.racer} className="h-7 w-7" />
				</li>
			))}
		</ul>
	);
}

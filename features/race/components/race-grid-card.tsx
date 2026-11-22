import { ArrowRight, Eye, Lock } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import type { RaceListItem } from "../types";
import { RacerAvatar } from "./racer-avatar";

/** Seats drawn for a lobby: everyone in, plus a few empty ones to fill. */
function seatsFor(count: number) {
	return Math.max(4, Math.min(8, count + 2));
}

/** An open lobby as a starting grid: who's lined up and the free seats. */
export function RaceGridCard({ race }: { race: RaceListItem }) {
	const seats = seatsFor(race.participantCount);
	const live = race.status !== "WAITING";
	return (
		<Link
			href={`/typing/race/${race.id}`}
			className={cn(
				"group relative flex flex-col gap-4 overflow-hidden rounded-2xl border bg-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-[0_12px_40px_-16px_hsl(var(--primary)/0.55)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
			)}
		>
			<span
				aria-hidden
				className="absolute inset-x-0 top-0 h-0.5 origin-left scale-x-0 bg-primary transition-transform duration-300 group-hover:scale-x-100"
			/>
			<div className="flex items-start justify-between gap-3">
				<div className="min-w-0">
					<p className="truncate font-semibold">{race.name}</p>
					<p className="mt-0.5 flex flex-wrap gap-x-2 text-xs text-muted-foreground">
						<span>{race.subMode} words</span>
						<span className="capitalize">{race.language}</span>
						{race.hasPunctuation && <span>punctuation</span>}
						{race.hasNumbers && <span>numbers</span>}
						{!race.isPublic && (
							<span className="flex items-center gap-1">
								<Lock className="h-3 w-3" /> invite only
							</span>
						)}
					</p>
				</div>
				{live ? (
					<span className="flex shrink-0 items-center gap-1.5 rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-primary">
						<span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
						Live
					</span>
				) : (
					<span className="flex shrink-0 items-center gap-1.5 text-[11px] uppercase tracking-wider text-success">
						<span className="h-1.5 w-1.5 animate-pulse rounded-full bg-success" />
						Open
					</span>
				)}
			</div>

			<ol className="grid grid-cols-4 gap-2" aria-label="Seats">
				{Array.from({ length: seats }, (_, i) => {
					const racer = race.racers[i];
					const filled = i < race.participantCount;
					return (
						<li
							key={racer?.id ?? `seat-${i}`}
							className={cn(
								"flex h-12 items-center justify-center rounded-lg border",
								filled ? "border-transparent bg-surface" : "border-dashed",
							)}
						>
							{racer ? (
								<RacerAvatar racer={racer} className="h-7 w-7" />
							) : filled ? (
								<span className="text-xs text-muted-foreground">+</span>
							) : (
								<span className="font-mono text-[10px] text-subtle">
									P{i + 1}
								</span>
							)}
						</li>
					);
				})}
			</ol>

			<div className="flex items-center justify-between text-sm">
				<span className="truncate text-muted-foreground">
					Hosted by {race.host.displayName}
				</span>
				<span className="flex items-center gap-1 font-medium text-primary">
					{live ? (
						<>
							<Eye className="h-4 w-4" /> Watch
						</>
					) : (
						<>
							Take a seat
							<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
						</>
					)}
				</span>
			</div>
		</Link>
	);
}

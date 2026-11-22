import { ArrowRight, Lock, Users } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import type { RaceListItem } from "../types";
import { RacerAvatar } from "./racer-avatar";

const statusLabel: Record<RaceListItem["status"], string> = {
	WAITING: "Open",
	COUNTDOWN: "Starting",
	RUNNING: "On track",
	FINISHED: "Finished",
	CANCELLED: "Cancelled",
};

const statusDot: Record<RaceListItem["status"], string> = {
	WAITING: "bg-success",
	COUNTDOWN: "bg-gold animate-pulse",
	RUNNING: "bg-primary animate-pulse",
	FINISHED: "bg-subtle",
	CANCELLED: "bg-subtle",
};

/** One race in the list, like a line on a departures board. */
export function RaceRow({ race }: { race: RaceListItem }) {
	const open = race.status === "WAITING";
	return (
		<li>
			<Link
				href={`/typing/race/${race.id}`}
				className="group grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-4 py-3.5 transition-colors hover:bg-accent/60 focus-visible:bg-accent focus-visible:outline-none sm:grid-cols-[6.5rem_1fr_10rem_4rem_6rem]"
			>
				<span className="hidden items-center gap-2 text-xs text-muted-foreground sm:flex">
					<span
						className={cn("h-1.5 w-1.5 rounded-full", statusDot[race.status])}
					/>
					{statusLabel[race.status]}
				</span>
				<span className="min-w-0">
					<span className="block truncate font-medium">{race.name}</span>
					<span className="flex flex-wrap gap-x-2 text-xs text-muted-foreground">
						<span>{race.subMode} words</span>
						<span className="capitalize">{race.language}</span>
						{race.hasPunctuation && <span>punctuation</span>}
						{race.hasNumbers && <span>numbers</span>}
						{!race.isPublic && (
							<span className="flex items-center gap-1">
								<Lock className="h-3 w-3" /> invite only
							</span>
						)}
					</span>
				</span>
				<span className="hidden min-w-0 items-center gap-2 text-sm text-muted-foreground sm:flex">
					<RacerAvatar racer={race.host} className="h-5 w-5" />
					<span className="truncate">{race.host.displayName}</span>
				</span>
				<span className="hidden items-center gap-1 font-mono text-xs text-muted-foreground sm:flex">
					<Users className="h-3.5 w-3.5" />
					{race.participantCount}
				</span>
				<span
					className={cn(
						"flex items-center justify-end gap-1 text-sm font-medium",
						open ? "text-primary" : "text-muted-foreground",
					)}
				>
					{open ? "Join" : "Watch"}
					<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
				</span>
			</Link>
		</li>
	);
}

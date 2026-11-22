import { Lock, Users } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import type { RaceListItem } from "../types";
import { RacerAvatar } from "./racer-avatar";

const statusLabel: Record<RaceListItem["status"], string> = {
	WAITING: "Open",
	COUNTDOWN: "Starting",
	RUNNING: "Racing",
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

export const RaceCard = ({ race }: { race: RaceListItem }) => (
	<Link
		href={`/typing/race/${race.id}`}
		className="group flex h-full flex-col justify-between gap-4 rounded-xl border bg-card p-4 transition-colors hover:border-foreground/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
	>
		<div className="space-y-1">
			<div className="flex items-center justify-between gap-2">
				<span className="truncate font-medium">{race.name}</span>
				<span className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
					<span
						className={cn("h-1.5 w-1.5 rounded-full", statusDot[race.status])}
					/>
					{statusLabel[race.status]}
				</span>
			</div>
			<p className="flex flex-wrap gap-x-2 text-xs text-muted-foreground">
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
		<div className="flex items-center justify-between text-sm">
			<span className="flex min-w-0 items-center gap-2 text-muted-foreground">
				<RacerAvatar racer={race.host} className="h-5 w-5" />
				<span className="truncate">{race.host.displayName}</span>
			</span>
			<span className="flex items-center gap-1 font-mono text-xs text-muted-foreground">
				<Users className="h-3.5 w-3.5" />
				{race.participantCount}
			</span>
		</div>
	</Link>
);

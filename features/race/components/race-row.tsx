import { Eye, Lock, LogIn } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { ago, describeRace, templateName, WIN_RULES } from "../rules";
import type { RaceListItem } from "../types";
import { RacerAvatar } from "./racer-avatar";

const STATUS = {
	WAITING: { label: "Open", dot: "bg-emerald-500" },
	COUNTDOWN: { label: "Starting", dot: "bg-amber-500 animate-pulse" },
	RUNNING: { label: "Live", dot: "bg-primary animate-pulse" },
	FINISHED: { label: "Finished", dot: "bg-subtle" },
	CANCELLED: { label: "Cancelled", dot: "bg-subtle" },
} as const;

/** One race in the list: everything about it on a single row. */
export function RaceRow({ race, meId }: { race: RaceListItem; meId?: string }) {
	const status = STATUS[race.status];
	const rule = WIN_RULES[race.winRule];
	const RuleIcon = rule.icon;
	const open = race.status === "WAITING";
	const mine = race.racers.some((r) => r?.id === meId);
	return (
		<li>
			<Link
				href={`/typing/race/${race.id}`}
				className="group grid items-center gap-x-5 gap-y-2 rounded-2xl border bg-card px-4 py-3.5 transition-colors hover:border-foreground/20 hover:bg-accent/40 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1.3fr)_minmax(0,1fr)_7rem]"
				aria-label={`${race.name}, ${status.label}, ${race.participantCount} racers`}
			>
				<div className="flex min-w-0 items-center gap-3">
					<RacerAvatar racer={race.host} className="h-9 w-9 shrink-0" />
					<div className="min-w-0">
						<p className="flex items-center gap-2">
							<span className="truncate font-medium">{race.name}</span>
							{!race.isPublic && (
								<Lock
									className="h-3.5 w-3.5 shrink-0 text-subtle"
									aria-label="Invite only"
								/>
							)}
						</p>
						<p className="truncate text-xs text-muted-foreground">
							{race.host.displayName}
							{race.host.username && ` · @${race.host.username}`} ·{" "}
							{ago(race.createdAt)}
						</p>
					</div>
				</div>

				<div className="min-w-0 space-y-1">
					<p className="flex flex-wrap items-center gap-1.5 text-xs">
						<span className="rounded-md bg-muted px-1.5 py-0.5 font-medium">
							{templateName(race.template)}
						</span>
						<span
							className="inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-muted-foreground"
							title={rule.explain}
						>
							<RuleIcon className="h-3 w-3" />
							{rule.short}
							{race.winRule === "FIRST_PAST_POST" && ` ≥${race.minAccuracy}%`}
						</span>
					</p>
					<p className="truncate text-xs text-muted-foreground">
						{describeRace(race)}
					</p>
				</div>

				<div className="flex items-center gap-3">
					<div className="flex -space-x-1.5">
						{race.racers
							.slice(0, 5)
							.map((r) =>
								r ? (
									<RacerAvatar
										key={r.id}
										racer={r}
										className="h-6 w-6 ring-2 ring-card"
									/>
								) : null,
							)}
					</div>
					<div className="text-xs leading-tight">
						<p className="font-mono tabular-nums">
							{race.participantCount}
							<span className="text-subtle">
								{" "}
								racer{race.participantCount === 1 ? "" : "s"}
							</span>
						</p>
						<p
							className="text-muted-foreground"
							title="Average practice best of the grid"
						>
							{race.gridWpm ? `~${race.gridWpm} wpm grid` : "new grid"}
						</p>
					</div>
				</div>

				<div className="flex items-center justify-between gap-2 md:justify-end">
					<span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
						<span className={cn("h-2 w-2 rounded-full", status.dot)} />
						{status.label}
					</span>
					<span
						className={cn(
							"inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors",
							open && !mine
								? "bg-primary text-primary-foreground"
								: "bg-muted group-hover:bg-background",
						)}
					>
						{open && !mine ? (
							<>
								<LogIn className="h-3.5 w-3.5" /> Join
							</>
						) : mine ? (
							"Open"
						) : (
							<>
								<Eye className="h-3.5 w-3.5" /> Watch
							</>
						)}
					</span>
				</div>
			</Link>
		</li>
	);
}

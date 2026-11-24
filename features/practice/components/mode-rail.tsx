"use client";

import {
	BookOpen,
	CalendarDays,
	FileText,
	Flame,
	GraduationCap,
	Keyboard,
	type LucideIcon,
	Target,
	TrendingUp,
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useDailyStreak } from "../hooks/use-daily-streak";
import type { Today } from "../hooks/use-today";
import type { PracticeKind } from "../search-params";

export const KIND_META: Record<
	PracticeKind,
	{ label: string; hint: string; icon: LucideIcon }
> = {
	free: {
		label: "Typing test",
		hint: "Common words, by time or count",
		icon: Keyboard,
	},
	adaptive: {
		label: "Adaptive",
		hint: "More of the keys you miss",
		icon: TrendingUp,
	},
	drill: {
		label: "Drills",
		hint: "Short sets aimed at one skill",
		icon: Target,
	},
	lesson: {
		label: "Lessons",
		hint: "Unlock letters one by one",
		icon: GraduationCap,
	},
	text: {
		label: "Real text",
		hint: "Passages from classic books",
		icon: BookOpen,
	},
	daily: {
		label: "Daily",
		hint: "Same text for everyone today",
		icon: CalendarDays,
	},
	custom: {
		label: "Your text",
		hint: "Paste anything to practice",
		icon: FileText,
	},
};

const ORDER: PracticeKind[] = [
	"free",
	"daily",
	"adaptive",
	"drill",
	"lesson",
	"text",
	"custom",
];
const GOAL_MINUTES = 15;

function TodayCard({
	signedIn,
	today,
	sessionLaps,
	sessionMs,
}: {
	signedIn: boolean;
	today?: Today;
	sessionLaps: number;
	sessionMs: number;
}) {
	const minutes = Math.floor(
		(signedIn ? (today?.ms ?? 0) : sessionMs) / 60_000,
	);
	const tests = signedIn ? (today?.tests ?? 0) : sessionLaps;
	const goal = Math.min(1, minutes / GOAL_MINUTES);
	const r = 15;
	const c = 2 * Math.PI * r;
	return (
		<section aria-label="Today" className="rounded-xl border p-4">
			<h2 className="text-xs uppercase tracking-wider text-subtle">Today</h2>
			<div className="mt-3 flex items-center gap-3">
				<svg
					viewBox="0 0 36 36"
					className="h-12 w-12 -rotate-90"
					aria-hidden="true"
				>
					<circle
						cx="18"
						cy="18"
						r={r}
						className="fill-none stroke-muted"
						strokeWidth="3.5"
					/>
					<circle
						cx="18"
						cy="18"
						r={r}
						className="fill-none stroke-primary transition-[stroke-dashoffset] duration-700"
						strokeWidth="3.5"
						strokeLinecap="round"
						strokeDasharray={c}
						strokeDashoffset={c * (1 - goal)}
					/>
				</svg>
				<div className="min-w-0 text-sm">
					<p>
						<span className="font-mono text-lg tabular-nums">{minutes}</span>
						<span className="text-muted-foreground"> / {GOAL_MINUTES} min</span>
					</p>
					<p className="text-xs text-muted-foreground">
						{tests} {tests === 1 ? "test" : "tests"}
						{!signedIn && " this session"}
					</p>
				</div>
			</div>
			{signedIn ? (
				<p className="mt-3 flex items-center gap-1.5 text-sm">
					<Flame
						className={cn(
							"h-4 w-4",
							today?.streak ? "text-primary" : "text-subtle",
						)}
					/>
					<span className="font-mono tabular-nums">{today?.streak ?? 0}</span>
					<span className="text-muted-foreground">
						day{today?.streak === 1 ? "" : "s"} streak
					</span>
				</p>
			) : (
				<p className="mt-3 text-xs text-muted-foreground">
					<Link
						href="/login"
						className="font-medium text-foreground underline-offset-4 hover:underline"
					>
						Sign in
					</Link>{" "}
					to keep a daily streak.
				</p>
			)}
		</section>
	);
}

/**
 * Practice modes. A column on large screens (icons only while a lap report
 * needs the room), a scrolling row of tabs on small ones.
 */
export function ModeRail({
	kind,
	onKind,
	compact,
	signedIn,
	today,
	sessionLaps,
	sessionMs,
}: {
	kind: PracticeKind;
	onKind: (kind: PracticeKind) => void;
	compact?: boolean;
	signedIn: boolean;
	today?: Today;
	sessionLaps: number;
	sessionMs: number;
}) {
	const dailyStreak = useDailyStreak().streak.current;
	return (
		<div className="space-y-4">
			<nav aria-label="Practice modes" data-tour="modes">
				<ul
					className={cn(
						"flex gap-1 overflow-x-auto lg:flex-col lg:overflow-visible",
						"-mx-1 px-1 pb-1 lg:mx-0 lg:px-0 lg:pb-0",
					)}
				>
					{ORDER.map((id) => {
						const meta = KIND_META[id];
						const Icon = meta.icon;
						const active = id === kind;
						return (
							<li key={id} className="shrink-0">
								<button
									type="button"
									onClick={() => onKind(id)}
									aria-current={active ? "page" : undefined}
									title={compact ? `${meta.label}: ${meta.hint}` : undefined}
									className={cn(
										"group flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors",
										"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
										active
											? "bg-primary/10 text-foreground"
											: "text-muted-foreground hover:bg-accent hover:text-foreground",
										compact && "lg:justify-center lg:px-0",
									)}
								>
									<span
										className={cn(
											"flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors",
											active
												? "bg-primary text-primary-foreground"
												: "bg-muted group-hover:bg-background",
										)}
									>
										<Icon className="h-4 w-4" />
									</span>
									<span className={cn("min-w-0", compact && "lg:sr-only")}>
										<span className="flex items-center gap-1.5 text-sm font-medium">
											{meta.label}
											{id === "daily" && dailyStreak > 0 && (
												<span
													className="inline-flex items-center gap-0.5 font-mono text-xs text-primary"
													title={`${dailyStreak}-day daily streak`}
												>
													<Flame className="h-3 w-3" />
													{dailyStreak}
												</span>
											)}
										</span>
										<span className="hidden text-xs text-muted-foreground lg:block">
											{meta.hint}
										</span>
									</span>
								</button>
							</li>
						);
					})}
				</ul>
			</nav>
			<div className={cn("hidden", !compact && "lg:block")}>
				<TodayCard
					signedIn={signedIn}
					today={today}
					sessionLaps={sessionLaps}
					sessionMs={sessionMs}
				/>
			</div>
		</div>
	);
}

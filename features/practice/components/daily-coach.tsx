"use client";

import { useQueryClient } from "@tanstack/react-query";
import {
	ArrowRight,
	CalendarDays,
	Check,
	Flame,
	Share2,
	Trophy,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ShareDialog } from "@/features/share/share-dialog";
import { XpTag } from "@/features/shared/components/xp-tag";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store";
import { useDaily } from "../hooks/use-daily";
import { useDailyStreak } from "../hooks/use-daily-streak";

function hoursLeft(endsAt: string) {
	const ms = new Date(endsAt).getTime() - Date.now();
	const h = Math.max(0, Math.floor(ms / 3_600_000));
	const m = Math.max(0, Math.floor((ms % 3_600_000) / 60_000));
	return h ? `${h}h ${m}m` : `${m}m`;
}

/** "05:12:09" until a time, never below zero. */
export function clockUntil(endsAt: string, now: number) {
	const s = Math.max(0, Math.ceil((new Date(endsAt).getTime() - now) / 1000));
	return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]
		.map((n) => String(n).padStart(2, "0"))
		.join(":");
}

/**
 * Ticks down to the next daily once today's is played. At zero it refetches
 * the daily, so the new text and a fresh streak state show up on their own.
 */
export function NextDailyCountdown({
	endsAt,
	className,
}: {
	endsAt: string;
	className?: string;
}) {
	const queryClient = useQueryClient();
	const [now, setNow] = useState(() => Date.now());
	const done = now >= new Date(endsAt).getTime();
	useEffect(() => {
		if (done) {
			void queryClient.invalidateQueries({ queryKey: ["daily"] });
			return;
		}
		const timer = setInterval(() => setNow(Date.now()), 1000);
		return () => clearInterval(timer);
	}, [done, queryClient]);
	return (
		<div
			className={cn(
				"flex items-center justify-between gap-3 rounded-lg bg-muted/60 px-3 py-2",
				className,
			)}
		>
			<span className="text-sm text-muted-foreground">
				{done ? "A new daily is ready" : "Next daily in"}
			</span>
			{!done && (
				<span
					role="timer"
					aria-label="Time until the next daily"
					className="font-mono text-lg font-semibold tabular-nums"
				>
					{clockUntil(endsAt, now)}
				</span>
			)}
		</div>
	);
}

/** "Nov 24" for a YYYY-MM-DD (UTC) day. */
export function dailyDay(date: string) {
	return new Date(`${date}T12:00:00.000Z`).toLocaleDateString(undefined, {
		month: "short",
		day: "numeric",
		timeZone: "UTC",
	});
}

/** The streak, big: the thing to come back for tomorrow. */
export function DailyStreakBadge({ className }: { className?: string }) {
	const { streak, synced } = useDailyStreak();
	const signedIn = useAuthStore((s) => s.isAuthenticated);
	return (
		<div className={cn("flex items-center gap-3", className)}>
			<span
				className={cn(
					"flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
					streak.current
						? "bg-primary text-primary-foreground"
						: "bg-muted text-subtle",
				)}
			>
				<Flame className="h-5 w-5" />
			</span>
			<div className="min-w-0">
				<p className="text-sm">
					<span className="font-mono text-2xl font-semibold tabular-nums">
						{streak.current}
					</span>{" "}
					<span className="text-muted-foreground">
						day{streak.current === 1 ? "" : "s"} in a row
					</span>
				</p>
				<p className="flex items-center gap-1 text-xs text-muted-foreground">
					{streak.playedToday ? (
						<>
							<Check className="h-3 w-3 text-success" /> Done for today
						</>
					) : streak.current ? (
						"Play today to keep it going"
					) : (
						"Play today to start a streak"
					)}
					{streak.best > streak.current && ` · best ${streak.best}`}
				</p>
				{!synced && !signedIn && (
					<p className="mt-0.5 text-xs text-subtle">
						Kept on this device.{" "}
						<Link
							href="/login?callbackURL=/typing/practice?kind=daily"
							className="underline underline-offset-2"
						>
							Sign in
						</Link>{" "}
						to sync devices and get ranked.
					</p>
				)}
			</div>
		</div>
	);
}

/**
 * The daily challenge beside the text: the streak, your place, the top of
 * the board and, after a run, a big share button.
 */
export function DailyCoach({
	language,
	after,
}: {
	language: string;
	/** Set once a run is done: what to share. */
	after?: {
		wpm: number;
		share?: () => Promise<{ url: string; image: string }>;
	};
}) {
	const daily = useDaily(language);
	const { streak } = useDailyStreak();
	const meId = useAuthStore((s) => s.user?.id);
	const signedIn = useAuthStore((s) => s.isAuthenticated);
	const [sharing, setSharing] = useState(false);
	const d = daily.data;
	if (!d) return null;
	const me = d.me;
	const day = dailyDay(d.date);
	const shareText = [
		`Keys Daily Challenge · ${day}:`,
		`${Math.round(after?.wpm ?? 0)} wpm`,
		me?.rank ? `#${me.rank} of ${d.entrants}` : null,
		streak.current > 1 ? `${streak.current}-day streak` : null,
	]
		.filter(Boolean)
		.join(" · ")
		.replace(": ·", ":");

	return (
		<section
			aria-label="Daily challenge"
			className="space-y-4 rounded-xl border p-4"
		>
			<h2 className="flex items-center gap-2 text-xs uppercase tracking-wider text-subtle">
				<CalendarDays className="h-3.5 w-3.5" /> Daily challenge · {day}
			</h2>

			<DailyStreakBadge />

			{/* After a run the report's footer carries the countdown. */}
			{streak.playedToday && !after && <NextDailyCountdown endsAt={d.endsAt} />}

			{after?.share && (
				<>
					<Button
						className="w-full"
						onClick={() => setSharing(true)}
						aria-label="Share today's result"
					>
						<Share2 className="mr-2 h-4 w-4" /> Share today&apos;s result
					</Button>
					<ShareDialog
						open={sharing}
						onOpenChange={setSharing}
						title="Share your daily"
						description="A link to your daily result; its preview shows the day, your speed, place and streak."
						prepare={after.share}
						text={`${shareText}. Same 30 words for everyone today. Your turn:`}
						target="daily"
						fileName={`keys-daily-${d.date}.png`}
					/>
				</>
			)}

			<p className="text-sm">
				{!signedIn ? (
					<>
						Everyone types the same {d.words} words today. Only your first run
						counts.
					</>
				) : me?.rank ? (
					<>
						Your first run is{" "}
						<span className="font-mono font-medium">#{me.rank}</span> of{" "}
						{d.entrants} ({Math.round(me.wpm ?? 0)} wpm). Later runs are
						practice.
					</>
				) : me?.attempts ? (
					"Your first run today isn't ranked (unverified email or flagged). Later runs are practice."
				) : (
					<>
						Same {d.words} words for everyone today.{" "}
						<span className="font-medium">Only your first run counts.</span>
					</>
				)}
			</p>

			<ol className="space-y-1 text-sm" aria-label="Today's top typists">
				{d.top.length === 0 && (
					<li className="text-xs text-muted-foreground">
						Nobody yet. Set the time to beat.
					</li>
				)}
				{d.top.map((e) => (
					<li
						key={e.userId}
						className={cn(
							"flex items-center gap-2 rounded-md px-1.5 py-1",
							e.userId === meId && "bg-primary/[0.06] font-medium",
						)}
					>
						<span className="w-5 font-mono text-xs text-subtle tabular-nums">
							{e.rank === 1 ? (
								<Trophy className="h-3.5 w-3.5 text-gold" />
							) : (
								e.rank
							)}
						</span>
						<span className="flex min-w-0 flex-1 items-baseline gap-1.5">
							<span className="truncate">{e.displayName}</span>
							<XpTag xp={e.xp} />
						</span>
						<span className="font-mono tabular-nums">{Math.round(e.wpm)}</span>
					</li>
				))}
			</ol>
			<div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
				<span>
					{d.entrants} {d.entrants === 1 ? "typist" : "typists"}
					{!streak.playedToday && <> · new text in {hoursLeft(d.endsAt)}</>}
				</span>
				<Link
					href="/daily"
					className="inline-flex items-center gap-0.5 font-medium text-foreground hover:underline"
				>
					Full board <ArrowRight className="h-3 w-3" />
				</Link>
			</div>
		</section>
	);
}

/**
 * The daily report's actions: no next lap or retry (today's text is done),
 * but when the next one comes, what the streak needs, and where to go now.
 */
export function DailyResultActions({ language }: { language: string }) {
	const daily = useDaily(language);
	const { streak } = useDailyStreak();
	// This run plays today, even before the saved streak catches up.
	const next = (streak.playedToday ? streak.current : streak.current + 1) + 1;
	return (
		<div className="flex flex-wrap items-center gap-x-4 gap-y-3">
			{daily.data && (
				<NextDailyCountdown
					endsAt={daily.data.endsAt}
					className="min-w-[15rem]"
				/>
			)}
			<p className="text-sm text-muted-foreground">
				Come back tomorrow for a{" "}
				<span className="font-medium text-foreground">{next}-day streak</span>.
			</p>
			<div className="flex flex-wrap items-center gap-2">
				<Button asChild variant="outline" className="gap-2">
					<Link href="/daily">
						<Trophy className="h-4 w-4" /> Full board
					</Link>
				</Button>
				<Button asChild variant="outline" className="gap-2">
					<Link href="/typing/practice">
						Free practice <ArrowRight className="h-4 w-4" />
					</Link>
				</Button>
			</div>
		</div>
	);
}

"use client";

import { Flame } from "lucide-react";
import Link from "next/link";
import { useDailyStreak } from "@/features/practice/hooks/use-daily-streak";
import { useMounted } from "@/hooks/use-mounted";
import { cn } from "@/lib/utils";

export const DAILY_PLAY_HREF = "/typing/practice?kind=daily";

/**
 * The daily challenge in the navbar: a flame that's lit once today's daily
 * is done, with the streak beside it. Not done yet, it opens today's daily
 * to play; done, it opens the daily board.
 */
export function DailyStreakButton() {
	const { streak } = useDailyStreak();
	// The device streak is only known in the browser.
	const mounted = useMounted();
	const lit = mounted && streak.playedToday;
	const days = mounted ? streak.current : 0;
	const label = lit
		? `Daily challenge: ${days}-day streak, done for today`
		: days
			? `Daily challenge: ${days}-day streak, play today to keep it`
			: "Daily challenge: play today's";
	return (
		<Link
			href={lit ? "/daily" : DAILY_PLAY_HREF}
			data-tour="daily"
			aria-label={label}
			title={label}
			className={cn(
				"inline-flex h-9 items-center gap-1 rounded-md px-2 text-sm font-medium transition-colors hover:bg-accent",
				lit ? "text-primary" : "text-muted-foreground hover:text-foreground",
			)}
		>
			<Flame
				className={cn("h-[1.1rem] w-[1.1rem]", lit && "fill-current")}
				aria-hidden
			/>
			{days > 0 && <span className="font-mono tabular-nums">{days}</span>}
		</Link>
	);
}

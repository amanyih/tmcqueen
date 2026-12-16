"use client";

import { ArrowRight, CheckCircle2, Flame } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useDailyStreak } from "@/features/practice/hooks/use-daily-streak";
import { DAILY_PLAY_HREF } from "@/features/shared/components/daily-streak-button";
import { Rail } from "@/features/shared/components/filters";
import { useMounted } from "@/hooks/use-mounted";
import { cn } from "@/lib/utils";

/** Today's daily from the races page: play it, or see where you placed. */
export function DailyRail() {
	const { streak } = useDailyStreak();
	const mounted = useMounted();
	const done = mounted && streak.playedToday;
	const days = mounted ? streak.current : 0;
	return (
		<Rail title="Daily challenge">
			<div className="flex items-center gap-3">
				<span
					className={cn(
						"flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
						done ? "bg-primary/10 text-primary" : "bg-muted text-subtle",
					)}
				>
					<Flame className={cn("h-5 w-5", done && "fill-current")} />
				</span>
				<div className="min-w-0">
					<p className="text-sm font-medium">
						{done ? (
							<span className="inline-flex items-center gap-1">
								<CheckCircle2 className="h-3.5 w-3.5 text-primary" /> Done for
								today
							</span>
						) : (
							"Not played today"
						)}
					</p>
					<p className="text-xs text-muted-foreground">
						{days > 0
							? `${days}-day streak${done ? "" : ", play to keep it"}`
							: "Same text for everyone. One try counts."}
					</p>
				</div>
			</div>
			<Button
				asChild
				variant={done ? "outline" : "default"}
				size="sm"
				className="mt-3 w-full"
			>
				<Link href={done ? "/daily" : DAILY_PLAY_HREF}>
					{done ? "See today's board" : "Play today's daily"}
					<ArrowRight className="ml-1.5 h-3.5 w-3.5" />
				</Link>
			</Button>
		</Rail>
	);
}

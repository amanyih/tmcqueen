"use client";

import { CalendarDays, Trophy } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store";
import { useDaily } from "../hooks/use-daily";

function hoursLeft(endsAt: string) {
	const ms = new Date(endsAt).getTime() - Date.now();
	const h = Math.max(0, Math.floor(ms / 3_600_000));
	const m = Math.max(0, Math.floor((ms % 3_600_000) / 60_000));
	return h ? `${h}h ${m}m` : `${m}m`;
}

/** The daily challenge beside the text: the rules, your place, the board. */
export function DailyCoach({ language }: { language: string }) {
	const daily = useDaily(language);
	const meId = useAuthStore((s) => s.user?.id);
	const signedIn = useAuthStore((s) => s.isAuthenticated);
	const d = daily.data;
	if (!d) return null;
	const me = d.me;

	return (
		<section aria-label="Daily challenge" className="rounded-xl border p-4">
			<h2 className="flex items-center gap-2 text-xs uppercase tracking-wider text-subtle">
				<CalendarDays className="h-3.5 w-3.5" /> Daily · {d.date}
			</h2>
			<p className="mt-2 text-sm">
				{!signedIn ? (
					<>
						Everyone types the same {d.words} words today.{" "}
						<Link
							href="/login?callbackURL=/typing/practice?kind=daily"
							className="font-medium underline-offset-4 hover:underline"
						>
							Sign in
						</Link>{" "}
						to be ranked.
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
			<ol className="mt-3 space-y-1 text-sm" aria-label="Today's top typists">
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
						<span className="min-w-0 flex-1 truncate">{e.displayName}</span>
						<span className="font-mono tabular-nums">{Math.round(e.wpm)}</span>
					</li>
				))}
			</ol>
			<p className="mt-3 text-xs text-muted-foreground">
				{d.entrants} {d.entrants === 1 ? "typist" : "typists"} today · new text
				in {hoursLeft(d.endsAt)}
			</p>
		</section>
	);
}

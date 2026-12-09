"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ArrowRight, CalendarDays, Info, Trophy, Users } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import {
	DailyStreakBadge,
	dailyDay,
	NextDailyCountdown,
} from "@/features/practice/components/daily-coach";
import type { DailyEntry } from "@/features/practice/hooks/use-daily";
import { useDaily } from "@/features/practice/hooks/use-daily";
import { useDailyStreak } from "@/features/practice/hooks/use-daily-streak";
import { RacerAvatar } from "@/features/race/components";
import { Segmented } from "@/features/shared/components/choice";
import { LanguageButton } from "@/features/shared/components/language-button";
import { LanguageSelect } from "@/features/shared/components/language-select";
import { XpTag } from "@/features/shared/components/xp-tag";
import { languageInfo } from "@/features/shared/languages";
import { get } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store";

type Day = {
	id: string;
	date: string;
	language: string;
	words: number;
	entrants: number;
};
type Entry = DailyEntry & { createdAt: string };
type Scope = "all" | "friends";

const DAY_MS = 24 * 60 * 60 * 1000;
/** Today and the six days before it (UTC), newest first. */
function lastWeek() {
	return Array.from({ length: 7 }, (_, i) =>
		new Date(Date.now() - i * DAY_MS).toISOString().slice(0, 10),
	);
}

function Rail({
	title,
	children,
}: {
	title: string;
	children: React.ReactNode;
}) {
	return (
		<section aria-label={title} className="rounded-2xl border bg-card p-4">
			<h2 className="mb-3 text-xs uppercase tracking-wider text-subtle">
				{title}
			</h2>
			{children}
		</section>
	);
}

const placeTone = ["text-gold", "text-silver", "text-bronze"];

export default function DailyPage() {
	const signedIn = useAuthStore((s) => s.isAuthenticated);
	const meId = useAuthStore((s) => s.user?.id);
	const days = useMemo(lastWeek, []);
	const [date, setDate] = useState(days[0]);
	const [language, setLanguage] = useState("english");
	const [scope, setScope] = useState<Scope>("all");
	const isToday = date === days[0];
	const today = useDaily(language);

	const day = useQuery({
		queryKey: ["daily", "day", date, language],
		queryFn: () =>
			get<Day>(`/daily/day?date=${date}&language=${language}`).catch(
				() => null,
			),
		placeholderData: keepPreviousData,
	});
	const board = useQuery({
		queryKey: ["daily", "board", day.data?.id, scope, signedIn],
		queryFn: () =>
			get<Entry[]>(
				`/daily/${day.data?.id}/board?limit=1000${scope === "friends" ? "&scope=friends" : ""}`,
			),
		enabled: !!day.data?.id && (scope === "all" || signedIn),
		placeholderData: keepPreviousData,
	});
	const rows = board.data ?? [];
	const mine = rows.find((r) => r.userId === meId);
	const median = rows.length
		? Math.round(rows[Math.floor(rows.length / 2)].wpm)
		: null;
	const { streak } = useDailyStreak();
	const played = isToday && (today.data?.me?.attempts ?? 0) > 0;

	return (
		<main className="container flex-grow py-6 md:py-8">
			<div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[16rem_minmax(0,1fr)] xl:grid-cols-[16rem_minmax(0,1fr)_19rem]">
				<aside className="order-2 space-y-4 lg:order-none lg:sticky lg:top-20 lg:self-start">
					<Rail title="Your streak">
						<DailyStreakBadge />
						{streak.playedToday && today.data && (
							<NextDailyCountdown endsAt={today.data.endsAt} className="mt-3" />
						)}
					</Rail>
					<Rail title="Day">
						<ul className="space-y-1" aria-label="Pick a day">
							{days.map((d, i) => (
								<li key={d}>
									<button
										type="button"
										onClick={() => setDate(d)}
										aria-current={d === date ? "date" : undefined}
										className={cn(
											"flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-sm transition-colors",
											d === date
												? "bg-primary/10 font-medium text-foreground"
												: "text-muted-foreground hover:bg-accent hover:text-foreground",
										)}
									>
										{i === 0 ? "Today" : i === 1 ? "Yesterday" : dailyDay(d)}
										<span className="font-mono text-xs text-subtle">
											{dailyDay(d)}
										</span>
									</button>
								</li>
							))}
						</ul>
						<div className="mt-3 border-t pt-3">
							<LanguageSelect value={language} onChange={setLanguage}>
								<LanguageButton language={language} />
							</LanguageSelect>
						</div>
					</Rail>
				</aside>

				<div className="order-1 min-w-0 space-y-4 lg:order-none">
					<header className="flex flex-wrap items-end justify-between gap-4">
						<div>
							<p className="flex items-center gap-2 text-xs uppercase tracking-wider text-primary">
								<CalendarDays className="h-3.5 w-3.5" /> Daily challenge
							</p>
							<h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
								{isToday ? "Today" : dailyDay(date)} ·{" "}
								{languageInfo(language).name}
							</h1>
							<p className="mt-1 text-sm text-muted-foreground">
								The same {day.data?.words ?? 30} words for everyone. Each
								typist&apos;s first run counts.
							</p>
						</div>
						{isToday && (
							<Link
								href={`/typing/practice?kind=daily${language !== "english" ? `&language=${language}` : ""}`}
								className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
							>
								{played ? "Practice today's text" : "Play today's daily"}
								<ArrowRight className="h-4 w-4" />
							</Link>
						)}
					</header>

					<div className="flex flex-wrap items-center justify-between gap-3">
						<Segmented
							label="Who"
							value={scope}
							options={[
								{ value: "all" as Scope, label: "Everyone" },
								{ value: "friends" as Scope, label: "Friends" },
							]}
							onChange={setScope}
						/>
						{mine && (
							<p className="text-sm">
								You: <span className="font-mono font-medium">#{mine.rank}</span>{" "}
								of {rows.length} · {Math.round(mine.wpm)} wpm
							</p>
						)}
					</div>

					<section
						aria-label="Daily leaderboard"
						data-tour="daily-board"
						className="overflow-hidden rounded-2xl border bg-card"
					>
						{scope === "friends" && !signedIn ? (
							<div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
								<Users className="h-6 w-6 text-subtle" />
								<p className="text-sm text-muted-foreground">
									<Link
										href="/login?callbackURL=/daily"
										className="font-medium text-foreground hover:underline"
									>
										Sign in
									</Link>{" "}
									to race your friends on the daily.
								</p>
							</div>
						) : day.data === null ? (
							<p className="px-6 py-14 text-center text-sm text-muted-foreground">
								Nobody played the {languageInfo(language).name} daily that day.
							</p>
						) : !board.data ? (
							<div className="space-y-2 p-4">
								{Array.from({ length: 6 }, (_, i) => (
									<Skeleton key={i} className="h-9 w-full" />
								))}
							</div>
						) : rows.length === 0 ? (
							<p className="px-6 py-14 text-center text-sm text-muted-foreground">
								{scope === "friends"
									? "None of your friends have played this one yet."
									: isToday
										? "Nobody yet. Set the time to beat."
										: "Nobody finished this one."}
							</p>
						) : (
							<table className="w-full text-sm">
								<thead className="border-b text-left text-xs text-muted-foreground">
									<tr>
										<th className="px-4 py-2.5 font-normal">Place</th>
										<th className="py-2.5 font-normal">Typist</th>
										<th className="py-2.5 text-right font-normal">WPM</th>
										<th className="hidden py-2.5 text-right font-normal sm:table-cell">
											Accuracy
										</th>
										<th className="hidden px-4 py-2.5 text-right font-normal sm:table-cell">
											Time (UTC)
										</th>
									</tr>
								</thead>
								<tbody>
									{rows.map((r) => (
										<tr
											key={r.userId}
											className={cn(
												"border-b last:border-0",
												r.userId === meId && "bg-primary/[0.06]",
											)}
										>
											<td
												className={cn(
													"px-4 py-2.5 font-mono tabular-nums",
													placeTone[r.rank - 1] ?? "text-muted-foreground",
												)}
											>
												{r.rank === 1 ? (
													<Trophy className="h-4 w-4" aria-label="1st" />
												) : (
													r.rank
												)}
											</td>
											<td className="py-2.5">
												<Link
													href={`/u/${r.username}`}
													className="flex items-center gap-2 hover:underline"
												>
													<RacerAvatar racer={r} className="h-6 w-6" />
													<span
														className={cn(r.userId === meId && "font-medium")}
													>
														{r.displayName}
													</span>
													<XpTag xp={r.xp} />
													{r.userId === meId && (
														<span className="text-xs text-subtle">you</span>
													)}
												</Link>
											</td>
											<td className="py-2.5 text-right font-mono font-medium tabular-nums">
												{Math.round(r.wpm)}
											</td>
											<td className="hidden py-2.5 text-right font-mono tabular-nums text-muted-foreground sm:table-cell">
												{r.accuracy.toFixed(1)}%
											</td>
											<td className="hidden px-4 py-2.5 text-right font-mono text-xs tabular-nums text-muted-foreground sm:table-cell">
												{new Date(r.createdAt).toISOString().slice(11, 16)}
											</td>
										</tr>
									))}
								</tbody>
							</table>
						)}
					</section>
				</div>

				<aside className="order-3 space-y-4 lg:col-start-2 xl:col-start-auto xl:sticky xl:top-20 xl:self-start">
					<Rail title={isToday ? "Today" : dailyDay(date)}>
						<dl className="grid grid-cols-3 gap-3">
							{[
								["Typists", rows.length],
								["Top", rows[0] ? Math.round(rows[0].wpm) : "–"],
								["Median", median ?? "–"],
							].map(([label, value]) => (
								<div key={label}>
									<dt className="text-[11px] uppercase tracking-wider text-subtle">
										{label}
									</dt>
									<dd className="mt-0.5 font-mono text-xl tabular-nums">
										{value}
									</dd>
								</div>
							))}
						</dl>
						{!signedIn && (
							<p className="mt-3 border-t pt-3 text-xs text-muted-foreground">
								<Link
									href="/login?callbackURL=/daily"
									className="font-medium text-foreground hover:underline"
								>
									Sign in
								</Link>{" "}
								to get ranked, see your friends and keep one streak on every
								device.
							</p>
						)}
					</Rail>
					<Rail title="How it works">
						<ul className="space-y-2.5 text-xs text-muted-foreground">
							{[
								"A new text every day at midnight UTC, the same for everyone in a language.",
								"Your first run counts. Run it again as much as you like; those are practice.",
								"Play on consecutive days to grow your streak. Miss a whole day and it starts over.",
								"Only verified accounts are ranked.",
							].map((line) => (
								<li key={line} className="flex gap-2">
									<Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
									{line}
								</li>
							))}
						</ul>
					</Rail>
				</aside>
			</div>
		</main>
	);
}

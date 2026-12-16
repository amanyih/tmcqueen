"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { ArrowRight, Info, Trophy } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { RatingBoard } from "@/features/leaderboard/rating-board";
import { subModesByMode } from "@/features/practice/search-params";
import { RacerAvatar } from "@/features/race/components";
import { levelOf } from "@/features/race/rules";
import { Segmented } from "@/features/shared/components/choice";
import { LanguageButton } from "@/features/shared/components/language-button";
import { LanguageSelect } from "@/features/shared/components/language-select";
import { XpTag } from "@/features/shared/components/xp-tag";
import { languageInfo } from "@/features/shared/languages";
import { get } from "@/lib/api-client";
import { authClient } from "@/lib/auth-client";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store";
import type { ModeType } from "@/types";

type Entry = {
	rank: number;
	userId: string;
	username: string;
	displayName: string;
	avatar: string;
	wpm: number;
	rawWpm: number;
	accuracy: number;
	consistency: number;
	xp: number;
	createdAt: string;
};

type Summary = {
	typists: number;
	median: number | null;
	top: number | null;
	me: { rank: number; wpm: number; accuracy: number; createdAt: string } | null;
	/** Weekly and monthly boards: when they start over. */
	endsAt?: string | null;
};

const placeTone = ["text-gold", "text-silver", "text-bronze"];
const placeRing = ["ring-gold/60", "ring-silver/60", "ring-bronze/60"];

const day = (iso: string) =>
	new Date(iso).toLocaleDateString(undefined, {
		month: "short",
		day: "numeric",
		year: "numeric",
	});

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

function Stat({
	label,
	value,
	sub,
}: {
	label: string;
	value: React.ReactNode;
	sub?: string;
}) {
	return (
		<div className="rounded-2xl border bg-card p-4">
			<dt className="text-[11px] uppercase tracking-wider text-subtle">
				{label}
			</dt>
			<dd className="mt-1 font-mono text-2xl tabular-nums">{value}</dd>
			{sub && (
				<dd className="mt-0.5 truncate text-xs text-muted-foreground">{sub}</dd>
			)}
		</div>
	);
}

function Podium({ rows, meId }: { rows: Entry[]; meId?: string }) {
	const order = [1, 0, 2].filter((i) => rows[i]);
	return (
		<ol className="grid gap-3 sm:grid-cols-3" aria-label="Top three">
			{order.map((i) => {
				const r = rows[i];
				return (
					<li
						key={r.userId}
						className={cn(
							"rounded-2xl border bg-card p-5 text-center",
							i === 0 && "sm:-translate-y-2 border-gold/40",
							r.userId === meId && "ring-2 ring-primary/40",
						)}
					>
						<p className={cn("font-mono text-sm", placeTone[i])}>#{i + 1}</p>
						<Link
							href={`/u/${r.username || r.userId}`}
							className="mt-2 inline-flex flex-col items-center gap-2 hover:underline"
						>
							<RacerAvatar
								racer={r}
								className={cn("h-14 w-14 ring-2", placeRing[i])}
							/>
							<span className="font-medium">{r.displayName}</span>
							<XpTag xp={r.xp} />
						</Link>
						<p className="mt-2 font-mono text-3xl tabular-nums">
							{Math.round(r.wpm)}
							<span className="ml-1 text-sm text-muted-foreground">wpm</span>
						</p>
						<p className="mt-1 text-xs text-muted-foreground">
							{r.accuracy.toFixed(1)}% · level {levelOf(r.xp)} ·{" "}
							{day(r.createdAt)}
						</p>
					</li>
				);
			})}
		</ol>
	);
}

type Board = "typing" | "races";
type Period = "all" | "month" | "week";

const PERIOD_LABEL: Record<Period, string> = {
	all: "All time",
	month: "Month",
	week: "Week",
};

/** "in 3 days", "in 5 hours": when a weekly or monthly board starts over. */
function startsOverIn(iso: string) {
	const hours = Math.max(1, Math.round((Date.parse(iso) - Date.now()) / 3.6e6));
	return hours >= 48
		? `in ${Math.round(hours / 24)} days`
		: `in ${hours} hours`;
}

export default function LeaderboardPage() {
	return (
		<Suspense fallback={null}>
			<Leaderboards />
		</Suspense>
	);
}

/** Typing test boards or the race rating board (?board=races). */
function Leaderboards() {
	const router = useRouter();
	const search = useSearchParams();
	const board: Board = search.get("board") === "races" ? "races" : "typing";
	const boardSwitch = (
		<Rail title="Board">
			<Segmented
				label="Board"
				value={board}
				options={[
					{ value: "typing" as Board, label: "Typing tests" },
					{ value: "races" as Board, label: "Race rating" },
				]}
				onChange={(next) =>
					router.replace(
						next === "races" ? "/leaderboard?board=races" : "/leaderboard",
						{ scroll: false },
					)
				}
			/>
		</Rail>
	);
	return (
		<main className="container flex-grow py-6 md:py-8">
			{board === "races" ? (
				<RatingBoard boardSwitch={boardSwitch} />
			) : (
				<TypingBoard boardSwitch={boardSwitch} />
			)}
		</main>
	);
}

function TypingBoard({ boardSwitch }: { boardSwitch: React.ReactNode }) {
	const meId = useAuthStore((s) => s.user?.id);
	const signedIn = useAuthStore((s) => s.isAuthenticated);
	const { data: session } = authClient.useSession();
	// Only verified accounts are ranked (the banner above offers the link).
	const unverified = Boolean(
		session?.user &&
			!session.user.emailVerified &&
			!(session.user as { isAnonymous?: boolean | null }).isAnonymous,
	);
	const [mode, setMode] = useState<ModeType>("time");
	const [subMode, setSubMode] = useState<number>(30);
	const [language, setLanguage] = useState("english");
	const [plain, setPlain] = useState<"any" | "plain">("any");
	const [period, setPeriod] = useState<Period>("all");

	const params = new URLSearchParams({
		mode: mode.toUpperCase(),
		submode: String(subMode),
		language,
		limit: "100",
	});
	if (period !== "all") params.set("period", period);
	if (plain === "plain") {
		params.set("punctuation", "false");
		params.set("numbers", "false");
	}
	const board = useQuery({
		queryKey: ["leaderboard", params.toString()],
		queryFn: () => get<Entry[]>(`/result/leaderboard?${params}`),
		placeholderData: keepPreviousData,
	});
	const summary = useQuery({
		queryKey: ["leaderboard", "summary", params.toString(), signedIn],
		queryFn: () => get<Summary>(`/result/leaderboard/summary?${params}`),
		placeholderData: keepPreviousData,
	});

	const rows = board.data ?? [];
	const s = summary.data;
	const testName = mode === "time" ? `${subMode} seconds` : `${subMode} words`;
	const practiceHref = `/typing/practice?${new URLSearchParams({
		...(mode === "words" ? { mode: "words" } : {}),
		subMode: String(subMode),
		...(language !== "english" ? { language } : {}),
	})}`;
	const nextUp = s?.me && s.me.rank > 1 ? rows[s.me.rank - 2] : undefined;

	return (
		<div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[16rem_minmax(0,1fr)] xl:grid-cols-[16rem_minmax(0,1fr)_19rem]">
			<aside className="order-2 space-y-4 lg:order-none lg:sticky lg:top-20 lg:self-start">
				{boardSwitch}
				<Rail title="When">
					<Segmented
						label="Period"
						value={period}
						options={(Object.keys(PERIOD_LABEL) as Period[]).map((p) => ({
							value: p,
							label: PERIOD_LABEL[p],
						}))}
						onChange={setPeriod}
					/>
				</Rail>
				<Rail title="Test">
					<div className="space-y-4">
						<Segmented
							label="Test type"
							value={mode}
							options={[
								{ value: "time" as ModeType, label: "Timed" },
								{ value: "words" as ModeType, label: "Words" },
							]}
							onChange={(value) => {
								setMode(value);
								setSubMode(value === "time" ? 30 : 25);
							}}
						/>
						<fieldset
							aria-label="Test length"
							className="flex flex-wrap gap-1.5"
						>
							{subModesByMode[mode].map((value) => (
								<button
									key={value}
									type="button"
									aria-pressed={subMode === value}
									onClick={() => setSubMode(value)}
									className={cn(
										"rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors",
										subMode === value
											? "bg-primary/10 text-foreground ring-1 ring-primary/40"
											: "bg-muted text-muted-foreground hover:text-foreground",
									)}
								>
									{mode === "time" ? `${value}s` : `${value} words`}
								</button>
							))}
						</fieldset>
						<LanguageSelect value={language} onChange={setLanguage}>
							<LanguageButton language={language} />
						</LanguageSelect>
						<Segmented
							label="Extras"
							value={plain}
							options={[
								{ value: "any", label: "Any text" },
								{ value: "plain", label: "Plain words" },
							]}
							onChange={setPlain}
						/>
					</div>
				</Rail>
			</aside>

			<div className="order-1 min-w-0 space-y-5 lg:order-none">
				<div>
					<h1 className="text-2xl font-semibold tracking-tight">Leaderboard</h1>
					<p className="mt-1 text-sm text-muted-foreground">
						Each typist&apos;s best {testName} in {languageInfo(language).name}
						{plain === "plain" && ", without punctuation or numbers"}
						{period === "week" && ", set this week (from Monday, UTC)"}
						{period === "month" && ", set this month (UTC)"}.
						{s?.endsAt && (
							<span className="ml-1 text-subtle">
								Starts over {startsOverIn(s.endsAt)}.
							</span>
						)}
					</p>
				</div>

				<dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
					<Stat label="typists" value={s?.typists ?? "–"} />
					<Stat
						label="top speed"
						value={s?.top ? Math.round(s.top) : "–"}
						sub={rows[0]?.displayName}
					/>
					<Stat label="median best" value={s?.median ?? "–"} sub="wpm" />
					<Stat
						label="your rank"
						value={s?.me ? `#${s.me.rank}` : "–"}
						sub={
							!signedIn
								? "Sign in to be ranked"
								: s?.me
									? `of ${s.typists}`
									: "No result for this test yet"
						}
					/>
				</dl>

				{board.isLoading ? (
					<Skeleton className="h-56 w-full rounded-2xl" />
				) : rows.length ? (
					<Podium rows={rows} meId={meId} />
				) : null}

				<div className="overflow-x-auto rounded-2xl border bg-card">
					<table className="w-full min-w-[42rem] text-sm">
						<caption className="sr-only">Leaderboard</caption>
						<thead className="border-b text-left text-xs text-muted-foreground">
							<tr>
								<th scope="col" className="px-4 py-2.5 font-normal">
									#
								</th>
								<th scope="col" className="px-2 py-2.5 font-normal">
									Typist
								</th>
								<th scope="col" className="px-2 py-2.5 text-right font-normal">
									WPM
								</th>
								<th scope="col" className="px-2 py-2.5 text-right font-normal">
									Raw
								</th>
								<th scope="col" className="px-2 py-2.5 text-right font-normal">
									Accuracy
								</th>
								<th scope="col" className="px-2 py-2.5 text-right font-normal">
									Consistency
								</th>
								<th scope="col" className="px-4 py-2.5 text-right font-normal">
									Date
								</th>
							</tr>
						</thead>
						<tbody>
							{board.error && (
								<tr>
									<td colSpan={7} className="px-4 py-6 text-destructive">
										Couldn&apos;t load the leaderboard: {board.error.message}
									</td>
								</tr>
							)}
							{!board.isLoading && !rows.length && !board.error && (
								<tr>
									<td
										colSpan={7}
										className="px-4 py-10 text-center text-muted-foreground"
									>
										{period === "all"
											? "No results for this test yet. Set the first time."
											: `Nobody has set a time ${period === "week" ? "this week" : "this month"} yet. Be the first.`}
									</td>
								</tr>
							)}
							{rows.map((r) => {
								const me = r.userId === meId;
								return (
									<tr
										key={r.userId}
										className={cn(
											"border-t first:border-t-0",
											me && "bg-primary/[0.06]",
										)}
									>
										<td
											className={cn(
												"px-4 py-2.5 font-mono tabular-nums",
												placeTone[r.rank - 1] ?? "text-muted-foreground",
											)}
										>
											{r.rank}
										</td>
										<td className="px-2 py-2">
											<Link
												href={`/u/${r.username || r.userId}`}
												className="flex items-center gap-2.5 hover:underline"
											>
												<RacerAvatar racer={r} className="h-7 w-7" />
												<span className="min-w-0">
													<span
														className={cn(
															"block truncate",
															me && "font-medium",
														)}
													>
														{r.displayName}
														{me && (
															<span className="ml-1 text-xs text-primary">
																you
															</span>
														)}
														<XpTag xp={r.xp} className="ml-1.5" />
													</span>
													<span className="block truncate text-xs text-muted-foreground">
														@{r.username} · level {levelOf(r.xp)}
													</span>
												</span>
											</Link>
										</td>
										<td className="px-2 py-2.5 text-right font-mono font-medium tabular-nums">
											{Math.round(r.wpm)}
										</td>
										<td className="px-2 py-2.5 text-right font-mono tabular-nums text-muted-foreground">
											{Math.round(r.rawWpm)}
										</td>
										<td className="px-2 py-2.5 text-right font-mono tabular-nums">
											{r.accuracy.toFixed(1)}%
										</td>
										<td className="px-2 py-2.5 text-right font-mono tabular-nums text-muted-foreground">
											{r.consistency ? `${Math.round(r.consistency)}%` : "–"}
										</td>
										<td className="whitespace-nowrap px-4 py-2.5 text-right text-xs text-muted-foreground">
											{day(r.createdAt)}
										</td>
									</tr>
								);
							})}
						</tbody>
					</table>
				</div>
			</div>

			<aside className="order-3 space-y-4 lg:order-none lg:col-start-2 xl:col-start-auto xl:sticky xl:top-20 xl:self-start">
				<Rail title="Your standing">
					{!signedIn ? (
						<p className="text-sm text-muted-foreground">
							<Link
								href="/login?callbackURL=/leaderboard"
								className="font-medium text-foreground hover:underline"
							>
								Sign in
							</Link>{" "}
							and take this test to get ranked.
						</p>
					) : s?.me ? (
						<div className="space-y-3">
							<p className="flex items-baseline gap-2">
								<Trophy className="h-5 w-5 translate-y-0.5 text-gold" />
								<span className="font-mono text-3xl tabular-nums">
									#{s.me.rank}
								</span>
								<span className="text-sm text-muted-foreground">
									of {s.typists}
								</span>
							</p>
							<p className="text-sm">
								Your best:{" "}
								<span className="font-mono">{Math.round(s.me.wpm)} wpm</span> ·{" "}
								{s.me.accuracy.toFixed(1)}% · {day(s.me.createdAt)}
							</p>
							{nextUp && (
								<p className="text-xs text-muted-foreground">
									{Math.max(1, Math.ceil(nextUp.wpm - s.me.wpm))} wpm to pass{" "}
									{nextUp.displayName} for #{nextUp.rank}.
								</p>
							)}
						</div>
					) : unverified ? (
						<p className="text-sm text-muted-foreground">
							Verify your email to appear on the leaderboard. Your results still
							count toward your profile.
						</p>
					) : (
						<p className="text-sm text-muted-foreground">
							You haven&apos;t taken this test yet.
						</p>
					)}
					<Link
						href={practiceHref}
						className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
					>
						Take this test <ArrowRight className="h-4 w-4" />
					</Link>
				</Rail>
				<Rail title="How it works">
					<ul className="space-y-2.5 text-xs text-muted-foreground">
						<li className="flex gap-2">
							<Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
							Each typist appears once, with their best net wpm for the chosen
							test.
						</li>
						<li className="flex gap-2">
							<Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
							Only Typing test and Adaptive results count. Drills, lessons and
							passages don&apos;t.
						</li>
						<li className="flex gap-2">
							<Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
							Ties go to higher accuracy, then whoever set it first.
						</li>
						<li className="flex gap-2">
							<Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
							Only verified accounts are ranked. Results whose numbers
							don&apos;t add up, or that look typed by a script, aren&apos;t
							counted.
						</li>
					</ul>
				</Rail>
			</aside>
		</div>
	);
}

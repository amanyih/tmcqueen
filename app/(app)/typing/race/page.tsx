"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Flag, Loader2, Plus, Search, Trophy, Zap } from "lucide-react";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type {
	Dashboard,
	RaceRow as MyRace,
	Page,
} from "@/features/profile/dashboard-types";
import { DailyRail } from "@/features/race/components/daily-rail";
import { FormatGrid } from "@/features/race/components/format-grid";
import { GrandPrixCard } from "@/features/race/components/grand-prix-card";
import { useCreateRace } from "@/features/race/components/new-race-button";
import { RaceRow } from "@/features/race/components/race-row";
import { RacerAvatar } from "@/features/race/components/racer-avatar";
import { StartLine } from "@/features/race/components/start-line";
import {
	ago,
	RACE_TEMPLATES,
	RULE_ORDER,
	WIN_RULES,
	type WinRule,
} from "@/features/race/rules";
import type { RaceListItem, RacePulse } from "@/features/race/types";
import { Segmented } from "@/features/shared/components/choice";
import { FilterChip, Rail } from "@/features/shared/components/filters";
import { LanguageButton } from "@/features/shared/components/language-button";
import { LanguageSelect } from "@/features/shared/components/language-select";
import { get } from "@/lib/api-client";
import { useAuthStore } from "@/store";

type Filters = {
	q: string;
	status: "all" | "open" | "live";
	language: string;
	template: string;
	winRule: "" | WinRule;
	length: "" | "short" | "medium" | "long";
};

const LENGTHS = {
	short: { label: "≤ 25", minWords: undefined, maxWords: 25 },
	medium: { label: "26–75", minWords: 26, maxWords: 75 },
	long: { label: "76+", minWords: 76, maxWords: undefined },
} as const;

function useDebounced<T>(value: T, ms = 250) {
	const [v, setV] = useState(value);
	useEffect(() => {
		const t = setTimeout(() => setV(value), ms);
		return () => clearTimeout(t);
	}, [value, ms]);
	return v;
}

const NO_FILTERS: Filters = {
	q: "",
	status: "all",
	language: "",
	template: "",
	winRule: "",
	length: "",
};

export default function RacesPage() {
	const signedIn = useAuthStore((s) => s.isAuthenticated);
	const meId = useAuthStore((s) => s.user?.id);
	const { create, quick, creating } = useCreateRace();
	const [f, setF] = useState<Filters>({
		q: "",
		status: "all",
		language: "",
		template: "",
		winRule: "",
		length: "",
	});
	const set = (u: Partial<Filters>) => setF((x) => ({ ...x, ...u }));
	const q = useDebounced(f.q);

	const params = new URLSearchParams({ page: "0", limit: "60" });
	if (q.trim()) params.set("q", q.trim());
	if (f.status !== "all") params.set("status", f.status);
	if (f.language) params.set("language", f.language);
	if (f.template) params.set("template", f.template);
	if (f.winRule) params.set("winRule", f.winRule);
	if (f.length) {
		const l = LENGTHS[f.length];
		if (l.minWords) params.set("minWords", String(l.minWords));
		if (l.maxWords) params.set("maxWords", String(l.maxWords));
	}
	const races = useQuery({
		queryKey: ["races", params.toString()],
		queryFn: () => get<RaceListItem[]>(`/race?${params}`),
		refetchInterval: 5_000,
		placeholderData: keepPreviousData,
	});
	const pulse = useQuery({
		queryKey: ["races", "pulse"],
		queryFn: () => get<RacePulse>("/race/pulse"),
		refetchInterval: 5_000,
	});
	const mine = useQuery({
		queryKey: ["dashboard", "me", "races-summary"],
		queryFn: () => get<Dashboard>("/dashboard/me?range=all"),
		enabled: signedIn,
		staleTime: 30_000,
	});
	const recent = useQuery({
		queryKey: ["race-history", "me", 0, 5],
		queryFn: () => get<Page<MyRace>>("/dashboard/me/races?page=0&limit=5"),
		enabled: signedIn,
	});

	const list = races.data ?? [];
	const live = list.filter((r) => r.status !== "WAITING");
	const open = list.filter((r) => r.status === "WAITING");
	const filtered = Boolean(
		q ||
			f.status !== "all" ||
			f.language ||
			f.template ||
			f.winRule ||
			f.length,
	);
	const p = pulse.data;
	const stats = mine.data?.races;

	return (
		<main className="container flex-grow py-6 md:py-8">
			<div className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
				<div>
					<p className="text-xs font-medium uppercase tracking-wider text-primary">
						Typing McQueen
					</p>
					<h1 className="text-2xl font-semibold tracking-tight">Races</h1>
				</div>
				<dl
					aria-label="Live now"
					className="flex flex-wrap items-baseline gap-x-6 gap-y-2 text-sm"
				>
					{(
						[
							["online", p?.racersOnline],
							["racing now", p?.racing],
							["open lobbies", p?.open],
							["races today", p?.racesToday],
						] as const
					).map(([label, value]) => (
						<div key={label} className="flex items-baseline gap-1.5">
							<dd className="order-1 font-mono text-lg font-medium tabular-nums">
								{value ?? "–"}
							</dd>
							<dt className="order-2 text-xs text-muted-foreground">{label}</dt>
						</div>
					))}
					<div className="flex items-baseline gap-1.5">
						<dd className="order-1 font-mono text-lg font-medium tabular-nums">
							{p?.fastestToday ? Math.round(p.fastestToday.wpm) : "–"}
						</dd>
						<dt className="order-2 text-xs text-muted-foreground">
							fastest today
						</dt>
						<dd className="order-3 max-w-40 truncate text-xs text-subtle">
							{p?.fastestToday
								? `wpm · ${p.fastestToday.racer.displayName}`
								: "nobody yet"}
						</dd>
					</div>
				</dl>
			</div>

			<div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[16rem_minmax(0,1fr)] xl:grid-cols-[16rem_minmax(0,1fr)_19rem]">
				{/* Left: your racing, then filters for the lobby list. */}
				<aside className="order-2 space-y-4 lg:order-none lg:sticky lg:top-20 lg:self-start">
					<Rail title="Your racing">
						{!signedIn ? (
							<p className="text-sm text-muted-foreground">
								Sign in to track races, wins and podiums. Guests race too: pick
								a name in the lobby.{" "}
								<Link
									href="/signup?callbackURL=/typing/race"
									className="font-medium text-foreground hover:underline"
								>
									Create an account
								</Link>
							</p>
						) : stats ? (
							<>
								{stats.rating && (
									<Link
										href="/leaderboard?board=races"
										className="mb-4 flex items-end justify-between gap-3 rounded-xl bg-muted/60 px-3 py-2.5 hover:bg-muted"
										data-testid="my-rating"
									>
										<span>
											<span className="block text-[10px] uppercase tracking-wider text-subtle">
												Race rating
											</span>
											<span className="font-mono text-2xl font-semibold tabular-nums">
												{stats.rating.rating}
											</span>
										</span>
										<span className="pb-1 text-right text-xs text-muted-foreground">
											{stats.rating.placed && stats.rating.rank
												? `#${stats.rating.rank} on the board`
												: `${stats.rating.racesToPlace} ${stats.rating.racesToPlace === 1 ? "race" : "races"} to place`}
											<span className="block text-subtle">
												peak {stats.rating.peak}
											</span>
										</span>
									</Link>
								)}
								<dl className="grid grid-cols-3 gap-3">
									{[
										["races", stats.entered],
										["wins", stats.wins],
										[
											"win rate",
											stats.finished
												? `${Math.round((stats.wins / stats.finished) * 100)}%`
												: "–",
										],
										["podiums", stats.podiums],
										[
											"avg place",
											stats.avgRank === null ? "–" : stats.avgRank.toFixed(1),
										],
										[
											"best wpm",
											stats.bestWpm === null ? "–" : Math.round(stats.bestWpm),
										],
									].map(([label, value]) => (
										<div key={label}>
											<dt className="text-[10px] uppercase tracking-wider text-subtle">
												{label}
											</dt>
											<dd className="font-mono text-lg tabular-nums">
												{value}
											</dd>
										</div>
									))}
								</dl>
							</>
						) : (
							<div className="h-24 animate-pulse rounded-lg bg-muted" />
						)}
						{signedIn && (recent.data?.items.length ?? 0) > 0 && (
							<ul className="mt-4 space-y-1 border-t pt-3">
								{recent.data?.items.map((r) => (
									<li key={r.id}>
										<Link
											href={`/typing/race/${r.race.id}`}
											className="flex items-center justify-between gap-2 rounded-lg px-1.5 py-1 text-sm hover:bg-accent"
										>
											<span className="truncate">{r.race.name}</span>
											<span className="shrink-0 font-mono text-xs text-muted-foreground">
												{r.completionTime === null
													? "DNF"
													: `${r.rank}/${r.race.racers}`}{" "}
												· {Math.round(r.wpm)}
											</span>
										</Link>
									</li>
								))}
								<li>
									<Link
										href="/profile/history?tab=races"
										className="block px-1.5 pt-1 text-xs text-muted-foreground hover:text-foreground"
									>
										All your races →
									</Link>
								</li>
							</ul>
						)}
					</Rail>

					<Rail title="Filter">
						<div className="space-y-4">
							<Segmented
								label="Status"
								value={f.status}
								options={[
									{ value: "all", label: "All" },
									{ value: "open", label: "Open" },
									{ value: "live", label: "Live" },
								]}
								onChange={(status) => set({ status })}
							/>
							<div className="flex items-center gap-2">
								<LanguageSelect
									value={f.language}
									onChange={(language) => set({ language })}
								>
									<LanguageButton
										language={f.language || "english"}
										label="Race language"
										display={f.language ? undefined : "Any language"}
									/>
								</LanguageSelect>
								{f.language && (
									<button
										type="button"
										className="text-xs text-muted-foreground hover:text-foreground"
										onClick={() => set({ language: "" })}
									>
										Clear
									</button>
								)}
							</div>
							<div>
								<p className="mb-1.5 text-xs text-muted-foreground">Winner</p>
								<fieldset
									aria-label="Winner"
									className="flex flex-wrap gap-1.5"
								>
									{RULE_ORDER.map((r) => (
										<FilterChip
											key={r}
											active={f.winRule === r}
											onClick={() => set({ winRule: f.winRule === r ? "" : r })}
										>
											{WIN_RULES[r].short}
										</FilterChip>
									))}
								</fieldset>
							</div>
							<div>
								<p className="mb-1.5 text-xs text-muted-foreground">Template</p>
								<fieldset
									aria-label="Template"
									className="flex flex-wrap gap-1.5"
								>
									{[
										...RACE_TEMPLATES.map((t) => ({ id: t.id, name: t.name })),
										{ id: "custom", name: "Custom" },
									].map((t) => (
										<FilterChip
											key={t.id}
											active={f.template === t.id}
											onClick={() =>
												set({ template: f.template === t.id ? "" : t.id })
											}
										>
											{t.name}
										</FilterChip>
									))}
								</fieldset>
							</div>
							<div>
								<p className="mb-1.5 text-xs text-muted-foreground">
									Length (words)
								</p>
								<fieldset
									aria-label="Length"
									className="flex flex-wrap gap-1.5"
								>
									{(Object.keys(LENGTHS) as (keyof typeof LENGTHS)[]).map(
										(k) => (
											<FilterChip
												key={k}
												active={f.length === k}
												onClick={() => set({ length: f.length === k ? "" : k })}
											>
												{LENGTHS[k].label}
											</FilterChip>
										),
									)}
								</fieldset>
							</div>
							{filtered && (
								<button
									type="button"
									className="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
									onClick={() => setF(NO_FILTERS)}
								>
									Clear all filters
								</button>
							)}
						</div>
					</Rail>
				</aside>

				{/* Center: race now, formats, then the races to join or watch. */}
				<div className="order-1 min-w-0 space-y-6 lg:order-none">
					<StartLine
						quick={quick}
						create={create}
						creating={creating}
						pulse={p}
					/>

					<Suspense fallback={null}>
						<GrandPrixCard />
					</Suspense>

					{races.error && (
						<p className="text-sm text-destructive">
							Couldn&apos;t load races: {races.error.message}
						</p>
					)}

					{live.length > 0 && (
						<section aria-label="On track now" className="space-y-2">
							<h2 className="flex items-center gap-2 text-sm font-semibold">
								<span className="relative flex h-2 w-2">
									<span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
									<span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
								</span>
								On track now{" "}
								<span className="font-mono text-xs font-normal text-subtle">
									{live.length}
								</span>
							</h2>
							<ul className="space-y-2">
								{live.map((r) => (
									<RaceRow key={r.id} race={r} meId={meId} />
								))}
							</ul>
						</section>
					)}

					<section aria-label="Open lobbies" className="space-y-2">
						<div className="flex flex-wrap items-center justify-between gap-2">
							<h2 className="text-sm font-semibold">
								Open lobbies{" "}
								<span className="font-mono text-xs font-normal text-subtle">
									{open.length}
								</span>
							</h2>
							<div className="relative w-full sm:w-72">
								<Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
								<Input
									aria-label="Search races"
									placeholder="Search by race, host or @username"
									value={f.q}
									onChange={(e) => set({ q: e.target.value })}
									className="h-9 pl-9"
								/>
							</div>
						</div>
						{races.isLoading ? (
							<div className="space-y-2">
								{[0, 1, 2].map((i) => (
									<div
										key={i}
										className="h-16 animate-pulse rounded-2xl bg-muted"
									/>
								))}
							</div>
						) : open.length === 0 ? (
							<div className="flex flex-col items-start gap-3 rounded-2xl border border-dashed px-5 py-4 sm:flex-row sm:items-center">
								<Flag className="h-5 w-5 shrink-0 text-primary" />
								<div className="min-w-0 flex-1">
									<p className="text-sm font-medium">
										{filtered ? "No lobbies match" : "No open lobbies"}
									</p>
									<p className="text-xs text-muted-foreground">
										{filtered
											? "Try fewer filters, or jump into a race right now."
											: "Be the first: a quick race starts in seconds, or open a lobby and send friends the link."}
									</p>
								</div>
								<div className="flex shrink-0 flex-wrap gap-2">
									<Button size="sm" onClick={quick} disabled={!!creating}>
										{creating === "quick" ? (
											<Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
										) : (
											<Zap className="mr-1.5 h-3.5 w-3.5" />
										)}
										Quick race
									</Button>
									{filtered ? (
										<Button
											size="sm"
											variant="outline"
											onClick={() => setF(NO_FILTERS)}
										>
											Clear filters
										</Button>
									) : (
										<Button
											size="sm"
											variant="outline"
											disabled={!!creating}
											onClick={() => create("classic")}
										>
											<Plus className="mr-1.5 h-3.5 w-3.5" />
											New lobby
										</Button>
									)}
								</div>
							</div>
						) : (
							<ul className="space-y-2">
								{open.map((r) => (
									<RaceRow key={r.id} race={r} meId={meId} />
								))}
							</ul>
						)}
					</section>

					<FormatGrid create={create} creating={creating} />
				</div>

				{/* Right: today's daily, latest winners, how races are won. */}
				<aside className="order-3 space-y-4 lg:order-none lg:col-start-2 xl:col-start-auto xl:sticky xl:top-20 xl:self-start">
					<DailyRail />
					<Rail title="Latest winners">
						{p?.recent.length ? (
							<ul className="space-y-2">
								{p.recent.slice(0, 6).map((w) => (
									<li key={w.raceId}>
										<Link
											href={`/typing/race/${w.raceId}`}
											className="flex items-center gap-2.5 rounded-lg px-1 py-0.5 hover:bg-accent"
										>
											{w.winner && (
												<RacerAvatar racer={w.winner} className="h-7 w-7" />
											)}
											<span className="min-w-0 flex-1">
												<span className="block truncate text-sm">
													<Trophy className="mr-1 inline h-3.5 w-3.5 -translate-y-px text-gold" />
													{w.winner?.displayName ?? "—"}
												</span>
												<span className="block truncate text-xs text-muted-foreground">
													{w.name} · {w.racers} racers · {ago(w.at)}
												</span>
											</span>
											<span className="font-mono text-xs tabular-nums text-muted-foreground">
												{Math.round(w.wpm)}
											</span>
										</Link>
									</li>
								))}
							</ul>
						) : (
							<p className="text-sm text-muted-foreground">
								No finished races yet.
							</p>
						)}
					</Rail>
					<Rail title="How races are won">
						<ul className="space-y-2.5">
							{RULE_ORDER.map((r) => {
								const rule = WIN_RULES[r];
								const Icon = rule.icon;
								return (
									<li key={r} className="flex gap-2.5 text-xs">
										<Icon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
										<span>
											<span className="font-medium text-foreground">
												{rule.label}.
											</span>{" "}
											<span className="text-muted-foreground">
												{rule.explain}
											</span>
										</span>
									</li>
								);
							})}
						</ul>
					</Rail>
				</aside>
			</div>
		</main>
	);
}

"use client";

import { Link2, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
	NewRaceButton,
	RaceRow,
	RacerAvatar,
} from "@/features/race/components";
import type { RaceListItem } from "@/features/race/types";
import { get } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store";

type RaceBoardEntry = {
	rank: number;
	userId: string;
	displayName: string;
	avatar: string;
	wins: number;
	completedRaces: number;
};

type MyRaceResult = {
	id: string;
	rank: number;
	isWinner: boolean;
	wpm: number;
	completionTime: number | null;
	race: { id: string; name: string; racers: number; createdAt: string };
};

const placeTone = ["text-gold", "text-silver", "text-bronze"];

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

/** Paste a race link (or id) to jump straight into its lobby. */
function JoinByLink() {
	const router = useRouter();
	const [value, setValue] = useState("");
	const id = value.match(UUID)?.[0];
	return (
		<form
			className="flex gap-2"
			onSubmit={(event) => {
				event.preventDefault();
				if (id) router.push(`/typing/race/${id}`);
			}}
		>
			<div className="relative flex-1">
				<Link2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" />
				<Input
					aria-label="Race link"
					placeholder="Paste a race link to join"
					className="pl-9"
					value={value}
					onChange={(e) => setValue(e.target.value)}
				/>
			</div>
			<Button type="submit" variant="outline" disabled={!id}>
				Go
			</Button>
		</form>
	);
}

export default function RaceArenaPage() {
	const signedIn = useAuthStore((s) => s.isAuthenticated);
	const [tab, setTab] = useState<"open" | "live">("open");
	const [races, setRaces] = useState<RaceListItem[] | null>(null);
	const [board, setBoard] = useState<RaceBoardEntry[]>([]);
	const [history, setHistory] = useState<MyRaceResult[]>([]);
	const [error, setError] = useState<string | null>(null);

	const loadRaces = useCallback(() => {
		setError(null);
		get<RaceListItem[]>("/race?page=0&limit=50")
			.then(setRaces)
			.catch((err) =>
				setError(err instanceof Error ? err.message : "Could not load races."),
			);
	}, []);

	useEffect(() => {
		loadRaces();
		const id = setInterval(loadRaces, 10_000);
		get<RaceBoardEntry[]>("/race/leaderboard?limit=5")
			.then(setBoard)
			.catch(() => undefined);
		return () => clearInterval(id);
	}, [loadRaces]);

	useEffect(() => {
		if (!signedIn) return;
		get<MyRaceResult[]>("/race/results/me?limit=5")
			.then(setHistory)
			.catch(() => undefined);
	}, [signedIn]);

	const open = useMemo(
		() => (races ?? []).filter((r) => r.status === "WAITING"),
		[races],
	);
	const live = useMemo(
		() => (races ?? []).filter((r) => r.status !== "WAITING"),
		[races],
	);
	const shown = tab === "open" ? open : live;

	return (
		<main className="container grid grid-cols-1 gap-10 py-10 lg:grid-cols-[minmax(0,1fr)_18rem]">
			<div className="min-w-0 space-y-8">
				<header className="relative overflow-hidden rounded-2xl border bg-card p-6 md:p-8">
					<div
						aria-hidden
						className="pointer-events-none absolute -right-6 top-0 h-full w-40 -skew-x-12 bg-[repeating-linear-gradient(90deg,hsl(var(--primary)/0.10)_0_10px,transparent_10px_22px)]"
					/>
					<div className="relative space-y-5">
						<div>
							<h1 className="text-2xl font-semibold tracking-tight">Races</h1>
							<p className="mt-1 max-w-md text-sm text-muted-foreground">
								Line up against friends in real time. Start a lobby in one click
								— it&apos;s named and set up for you, change anything you like.
							</p>
						</div>
						<div className="flex flex-wrap items-center gap-3">
							{signedIn ? (
								<NewRaceButton size="lg" />
							) : (
								<Button asChild size="lg">
									<Link href="/login?callbackURL=/typing/race">
										Sign in to race
									</Link>
								</Button>
							)}
							<div className="min-w-[16rem] flex-1">
								<JoinByLink />
							</div>
						</div>
					</div>
				</header>

				<section aria-labelledby="race-list" className="space-y-3">
					<div className="flex items-center justify-between">
						<div className="flex items-center gap-1" role="tablist">
							<h2 id="race-list" className="sr-only">
								Races
							</h2>
							{(
								[
									["open", "Open", open.length],
									["live", "On track", live.length],
								] as const
							).map(([key, label, count]) => (
								<button
									key={key}
									type="button"
									role="tab"
									aria-selected={tab === key}
									onClick={() => setTab(key)}
									className={cn(
										"flex h-8 items-center gap-1.5 rounded-md px-3 text-sm transition-colors",
										tab === key
											? "bg-secondary font-medium text-foreground"
											: "text-muted-foreground hover:text-foreground",
									)}
								>
									{label}
									<span className="font-mono text-xs text-subtle">{count}</span>
								</button>
							))}
						</div>
						<Button
							variant="ghost"
							size="icon"
							onClick={loadRaces}
							aria-label="Refresh races"
						>
							<RefreshCw className="h-4 w-4" />
						</Button>
					</div>
					{error && <p className="text-sm text-destructive">{error}</p>}
					{races === null && !error ? (
						<div className="space-y-2">
							{[0, 1, 2].map((i) => (
								<div
									key={i}
									className="h-14 animate-pulse rounded-xl bg-muted"
								/>
							))}
						</div>
					) : shown.length === 0 ? (
						<div className="rounded-xl border border-dashed px-6 py-12 text-center">
							<p className="font-medium">
								{tab === "open"
									? "No open lobbies right now"
									: "Nobody is racing right now"}
							</p>
							<p className="mt-1 text-sm text-muted-foreground">
								{signedIn
									? "Start one — it only takes a click."
									: "Sign in to start one and invite your friends."}
							</p>
							{signedIn && tab === "open" && (
								<NewRaceButton variant="outline" className="mt-4">
									Start a race
								</NewRaceButton>
							)}
						</div>
					) : (
						<ul className="divide-y overflow-hidden rounded-xl border bg-card">
							{shown.map((race) => (
								<RaceRow key={race.id} race={race} />
							))}
						</ul>
					)}
				</section>
			</div>

			<aside className="space-y-8">
				<section className="space-y-3">
					<h2 className="text-xs font-medium uppercase tracking-wider text-subtle">
						Top racers
					</h2>
					{board.length === 0 ? (
						<p className="text-sm text-muted-foreground">
							No races finished yet.
						</p>
					) : (
						<ol className="space-y-2.5">
							{board.map((entry) => (
								<li
									key={entry.userId}
									className="flex items-center gap-2.5 text-sm"
								>
									<span
										className={cn(
											"w-4 font-mono text-xs tabular-nums",
											placeTone[entry.rank - 1] ?? "text-subtle",
										)}
									>
										{entry.rank}
									</span>
									<RacerAvatar racer={entry} className="h-6 w-6" />
									<span className="flex-1 truncate">{entry.displayName}</span>
									<span className="font-mono text-xs tabular-nums text-muted-foreground">
										{entry.wins} wins
									</span>
								</li>
							))}
						</ol>
					)}
					<Link
						href="/leaderboard"
						className="inline-block text-sm text-muted-foreground hover:text-foreground"
					>
						Full leaderboard →
					</Link>
				</section>

				{signedIn && (
					<section className="space-y-3">
						<h2 className="text-xs font-medium uppercase tracking-wider text-subtle">
							Your recent races
						</h2>
						{history.length === 0 ? (
							<p className="text-sm text-muted-foreground">
								You haven&apos;t raced yet.
							</p>
						) : (
							<ul className="space-y-2 text-sm">
								{history.map((result) => (
									<li key={result.id}>
										<Link
											href={`/typing/race/${result.race.id}`}
											className="flex items-center justify-between gap-2 hover:text-foreground"
										>
											<span className="truncate">{result.race.name}</span>
											<span className="shrink-0 font-mono text-xs tabular-nums text-muted-foreground">
												{result.completionTime === null
													? "DNF"
													: `#${result.rank}/${result.race.racers} · ${Math.round(result.wpm)} wpm`}
											</span>
										</Link>
									</li>
								))}
							</ul>
						)}
					</section>
				)}
			</aside>
		</main>
	);
}

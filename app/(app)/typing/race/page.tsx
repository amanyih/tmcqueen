"use client";

import { RefreshCw } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { CreateRace, RaceCard, RacerAvatar } from "@/features/race/components";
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

export default function RaceArenaPage() {
	const signedIn = useAuthStore((s) => s.isAuthenticated);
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

	return (
		<main className="container grid grid-cols-1 gap-10 py-10 lg:grid-cols-[minmax(0,1fr)_18rem]">
			<div className="min-w-0 space-y-8">
				<header className="flex flex-wrap items-end justify-between gap-4">
					<div>
						<h1 className="text-2xl font-semibold tracking-tight">Races</h1>
						<p className="mt-1 text-sm text-muted-foreground">
							Join an open lobby or start your own and invite friends.
						</p>
					</div>
					<div className="flex gap-2">
						<Button
							variant="ghost"
							size="icon"
							onClick={loadRaces}
							aria-label="Refresh races"
						>
							<RefreshCw className="h-4 w-4" />
						</Button>
						{signedIn ? (
							<CreateRace />
						) : (
							<Button asChild>
								<Link href="/login?callbackURL=/typing/race">
									Sign in to race
								</Link>
							</Button>
						)}
					</div>
				</header>

				<section aria-labelledby="open-races" className="space-y-3">
					<h2
						id="open-races"
						className="text-xs font-medium uppercase tracking-wider text-subtle"
					>
						Open races
					</h2>
					{error && <p className="text-sm text-destructive">{error}</p>}
					{races === null && !error && (
						<div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
							{[0, 1, 2].map((i) => (
								<div
									key={i}
									className="h-28 animate-pulse rounded-xl bg-muted"
								/>
							))}
						</div>
					)}
					{races?.length === 0 && (
						<div className="rounded-xl border border-dashed px-6 py-12 text-center">
							<p className="font-medium">No open races right now</p>
							<p className="mt-1 text-sm text-muted-foreground">
								{signedIn
									? "Create one and invite your friends."
									: "Sign in to create one and invite your friends."}
							</p>
						</div>
					)}
					<div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
						{races?.map((race) => (
							<RaceCard key={race.id} race={race} />
						))}
					</div>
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

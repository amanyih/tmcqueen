"use client";

import { RefreshCw, Trophy } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { CreateRace, RaceCard, RacerAvatar } from "@/features/race/components";
import type { RaceListItem } from "@/features/race/types";
import { get } from "@/lib/api-client";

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

export default function RaceArenaPage() {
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
		get<MyRaceResult[]>("/race/results/me?limit=5")
			.then(setHistory)
			.catch(() => undefined);
		return () => clearInterval(id);
	}, [loadRaces]);

	return (
		<main className="container mx-auto grid grid-cols-1 gap-8 px-4 py-8 lg:grid-cols-7 lg:px-8">
			<div className="space-y-6 lg:col-span-5">
				<header className="flex flex-wrap items-center justify-between gap-4">
					<h1 className="text-4xl font-bold tracking-tight text-primary">
						Race Arena
					</h1>
					<div className="flex gap-2">
						<Button
							variant="outline"
							size="icon"
							onClick={loadRaces}
							aria-label="Refresh races"
						>
							<RefreshCw className="h-4 w-4" />
						</Button>
						<CreateRace />
					</div>
				</header>

				<section aria-labelledby="open-races">
					<h2 id="open-races" className="mb-4 text-2xl font-semibold">
						Open races
					</h2>
					{error && <p className="text-destructive">{error}</p>}
					{races === null && !error && (
						<p className="text-muted-foreground">Loading races...</p>
					)}
					{races?.length === 0 && (
						<div className="rounded-lg bg-muted p-8 text-center text-muted-foreground">
							No open races right now. Create one and invite your friends!
						</div>
					)}
					<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
						{races?.map((race) => (
							<RaceCard key={race.id} race={race} />
						))}
					</div>
				</section>
			</div>

			<aside className="space-y-8 lg:col-span-2">
				<section className="rounded-lg border border-border bg-card p-4">
					<h2 className="mb-3 flex items-center gap-2 text-xl font-semibold text-primary">
						<Trophy className="h-5 w-5" /> Top racers
					</h2>
					{board.length === 0 ? (
						<p className="text-sm text-muted-foreground">
							No races finished yet.
						</p>
					) : (
						<ol className="space-y-2">
							{board.map((entry) => (
								<li
									key={entry.userId}
									className="flex items-center gap-2 text-sm"
								>
									<span className="w-5 tabular-nums text-muted-foreground">
										{entry.rank}
									</span>
									<RacerAvatar racer={entry} className="h-6 w-6" />
									<span className="flex-1 truncate">{entry.displayName}</span>
									<span className="tabular-nums">{entry.wins} wins</span>
								</li>
							))}
						</ol>
					)}
					<Button variant="link" className="mt-2 px-0" asChild>
						<Link href="/leaderboard">Full leaderboard</Link>
					</Button>
				</section>

				<section className="rounded-lg border border-border bg-card p-4">
					<h2 className="mb-3 text-xl font-semibold text-primary">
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
										className="flex items-center justify-between gap-2 hover:underline"
									>
										<span className="truncate">{result.race.name}</span>
										<span className="shrink-0 tabular-nums text-muted-foreground">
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
			</aside>
		</main>
	);
}

"use client";

import { useQuery } from "@tanstack/react-query";
import { Flag } from "lucide-react";
import Link from "next/link";
import {
	NewRaceButton,
	RaceGridCard,
	RaceHero,
	WinnersTicker,
} from "@/features/race/components";
import type { RaceListItem, RacePulse } from "@/features/race/types";
import { get } from "@/lib/api-client";
import { useAuthStore } from "@/store";

type MyRaceResult = {
	id: string;
	rank: number;
	isWinner: boolean;
	wpm: number;
	completionTime: number | null;
	race: { id: string; name: string; racers: number; createdAt: string };
};

function SectionTitle({
	children,
	count,
	live,
}: {
	children: React.ReactNode;
	count?: number;
	live?: boolean;
}) {
	return (
		<h2 className="flex items-center gap-2 text-sm font-semibold">
			{live && (
				<span className="relative flex h-2 w-2">
					<span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
					<span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
				</span>
			)}
			{children}
			{count !== undefined && (
				<span className="font-mono text-xs font-normal text-subtle">
					{count}
				</span>
			)}
		</h2>
	);
}

export default function RaceArenaPage() {
	const signedIn = useAuthStore((s) => s.isAuthenticated);
	const races = useQuery({
		queryKey: ["races"],
		queryFn: () => get<RaceListItem[]>("/race?page=0&limit=50"),
		refetchInterval: 5_000,
	});
	const pulse = useQuery({
		queryKey: ["races", "pulse"],
		queryFn: () => get<RacePulse>("/race/pulse"),
		refetchInterval: 5_000,
	});
	const history = useQuery({
		queryKey: ["me", "races"],
		queryFn: () => get<MyRaceResult[]>("/race/results/me?limit=5"),
		enabled: signedIn,
	});

	const all = races.data ?? [];
	const open = all.filter((r) => r.status === "WAITING");
	const live = all.filter((r) => r.status !== "WAITING");

	return (
		<main className="container space-y-8 py-8">
			<RaceHero pulse={pulse.data} races={all} signedIn={signedIn} />

			<WinnersTicker recent={pulse.data?.recent ?? []} />

			{live.length > 0 && (
				<section className="space-y-3" aria-label="On track now">
					<SectionTitle count={live.length} live>
						On track now
					</SectionTitle>
					<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
						{live.map((race) => (
							<RaceGridCard key={race.id} race={race} />
						))}
					</div>
				</section>
			)}

			<div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_17rem]">
				<section className="space-y-3" aria-label="Starting grids">
					<SectionTitle count={open.length}>Starting grids</SectionTitle>
					{races.error && (
						<p className="text-sm text-destructive">
							Couldn&apos;t load races: {races.error.message}
						</p>
					)}
					{races.isLoading ? (
						<div className="grid gap-4 sm:grid-cols-2">
							{[0, 1, 2, 3].map((i) => (
								<div
									key={i}
									className="h-44 animate-pulse rounded-2xl bg-muted"
								/>
							))}
						</div>
					) : open.length === 0 ? (
						<div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed px-6 py-14 text-center">
							<Flag className="h-6 w-6 text-primary" />
							<p className="font-medium">The grid is empty</p>
							<p className="text-sm text-muted-foreground">
								{signedIn
									? "Be the one who starts it. Friends can join from your link."
									: "Sign in to start a race and invite your friends."}
							</p>
							{signedIn && <NewRaceButton>Start a race</NewRaceButton>}
						</div>
					) : (
						<div className="grid gap-4 sm:grid-cols-2">
							{open.map((race) => (
								<RaceGridCard key={race.id} race={race} />
							))}
						</div>
					)}
				</section>

				<aside className="space-y-3">
					<SectionTitle>Your recent races</SectionTitle>
					{!signedIn ? (
						<p className="text-sm text-muted-foreground">
							<Link
								href="/login?callbackURL=/typing/race"
								className="font-medium text-foreground hover:underline"
							>
								Sign in
							</Link>{" "}
							to see your race history.
						</p>
					) : !history.data?.length ? (
						<p className="text-sm text-muted-foreground">
							You haven&apos;t raced yet.
						</p>
					) : (
						<ul className="divide-y rounded-xl border bg-card">
							{history.data.map((result) => (
								<li key={result.id}>
									<Link
										href={`/typing/race/${result.race.id}`}
										className="flex items-center justify-between gap-2 px-3 py-2.5 text-sm hover:bg-accent/60"
									>
										<span className="truncate">{result.race.name}</span>
										<span className="shrink-0 font-mono text-xs text-muted-foreground">
											{result.completionTime === null
												? "DNF"
												: `#${result.rank}/${result.race.racers}`}
										</span>
									</Link>
								</li>
							))}
						</ul>
					)}
				</aside>
			</div>
		</main>
	);
}

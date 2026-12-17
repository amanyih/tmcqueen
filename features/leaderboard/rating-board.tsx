"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { Info, Trophy, Zap } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { RacerAvatar } from "@/features/race/components/racer-avatar";
import type { MyRating } from "@/features/race/components/rating-change";
import { Segmented } from "@/features/shared/components/choice";
import { Rail } from "@/features/shared/components/filters";
import { Podium } from "@/features/shared/components/podium";
import { get } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store";
import { BoardStat } from "./board-stat";

export type RatingEntry = {
	rank: number;
	userId: string;
	username: string;
	displayName: string;
	avatar: string;
	rating: number;
	peak: number;
	races: number;
	wins: number;
};

export type RatingBoardData = {
	entries: RatingEntry[];
	racers: number;
	placementRaces: number;
	me: MyRating | null;
};

const placeTone = ["text-gold", "text-silver", "text-bronze"];

/**
 * The race rating board: center table and its right rail. The left rail
 * (board switch, scope) is passed in so it sits with the page's own.
 */
export function RatingBoard({ boardSwitch }: { boardSwitch: React.ReactNode }) {
	const meId = useAuthStore((s) => s.user?.id);
	const signedIn = useAuthStore((s) => s.isAuthenticated);
	const [scope, setScope] = useState<"everyone" | "friends">("everyone");
	const board = useQuery({
		queryKey: ["ratings", scope, signedIn],
		queryFn: () => get<RatingBoardData>(`/ratings?limit=100&scope=${scope}`),
		placeholderData: keepPreviousData,
	});
	const data = board.data;
	const rows = data?.entries ?? [];
	const me = data?.me;

	return (
		<div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[16rem_minmax(0,1fr)] xl:grid-cols-[16rem_minmax(0,1fr)_19rem]">
			<aside className="order-2 space-y-4 lg:order-none lg:sticky lg:top-20 lg:self-start">
				{boardSwitch}
				{signedIn && (
					<Rail title="Who">
						<Segmented
							label="Who"
							value={scope}
							options={[
								{ value: "everyone", label: "Everyone" },
								{ value: "friends", label: "Friends" },
							]}
							onChange={setScope}
						/>
					</Rail>
				)}
			</aside>

			<div className="order-1 min-w-0 space-y-5 lg:order-none">
				<div>
					<h1 className="text-2xl font-semibold tracking-tight">Race rating</h1>
					<p className="mt-1 text-sm text-muted-foreground">
						Who wins races, weighed by who they beat.{" "}
						{scope === "friends"
							? "You and your friends."
							: `${data?.racers ?? "–"} rated racers.`}
					</p>
				</div>

				<dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
					<BoardStat label="racers" value={data?.racers ?? "–"} />
					<BoardStat
						label="top rating"
						value={rows[0]?.rating ?? "–"}
						sub={rows[0]?.displayName}
					/>
					<BoardStat
						label="your rating"
						value={me ? me.rating : "–"}
						sub={
							!signedIn
								? "Sign in to get a rating"
								: !me
									? "Guests race unrated"
									: me.placed
										? `Peak ${me.peak}`
										: "Not placed yet"
						}
					/>
					<BoardStat
						label="your rank"
						value={me?.rank ? `#${me.rank}` : "–"}
						sub={
							!signedIn
								? "Sign in to be ranked"
								: me?.rank
									? `of ${data?.racers}`
									: me && !me.placed
										? `${me.racesToPlace} more ${me.racesToPlace === 1 ? "race" : "races"} to place`
										: "Not on the board"
						}
					/>
				</dl>

				{board.isLoading ? (
					<Skeleton className="h-56 w-full rounded-2xl" />
				) : rows.length ? (
					<div className="rounded-2xl border bg-card px-4 pt-8 sm:px-8">
						<Podium
							label="Top three"
							places={rows.slice(0, 3).map((r) => ({
								id: r.userId,
								name: r.displayName,
								avatar: r.avatar,
								href: `/u/${r.username || r.userId}`,
								value: r.rating,
								detail: `${r.wins} ${r.wins === 1 ? "win" : "wins"} · ${r.races} races`,
								tag: r.userId === meId ? "you" : undefined,
								me: r.userId === meId,
							}))}
						/>
					</div>
				) : null}

				<div className="overflow-x-auto rounded-2xl border bg-card">
					<table className="w-full min-w-[36rem] text-sm">
						<caption className="sr-only">Race rating board</caption>
						<thead className="border-b text-left text-xs text-muted-foreground">
							<tr>
								<th scope="col" className="px-4 py-2.5 font-normal">
									#
								</th>
								<th scope="col" className="px-2 py-2.5 font-normal">
									Racer
								</th>
								<th scope="col" className="px-2 py-2.5 text-right font-normal">
									Rating
								</th>
								<th scope="col" className="px-2 py-2.5 text-right font-normal">
									Peak
								</th>
								<th scope="col" className="px-2 py-2.5 text-right font-normal">
									Races
								</th>
								<th scope="col" className="px-4 py-2.5 text-right font-normal">
									Wins
								</th>
							</tr>
						</thead>
						<tbody>
							{board.error && (
								<tr>
									<td colSpan={6} className="px-4 py-6 text-destructive">
										Couldn&apos;t load the rating board: {board.error.message}
									</td>
								</tr>
							)}
							{!board.isLoading && !board.error && !rows.length && (
								<tr>
									<td
										colSpan={6}
										className="px-4 py-10 text-center text-muted-foreground"
									>
										Nobody has placed yet. Race {data?.placementRaces ?? 5}{" "}
										rated races to be the first.
									</td>
								</tr>
							)}
							{rows.map((r) => {
								const mine = r.userId === meId;
								return (
									<tr
										key={r.userId}
										className={cn(
											"border-t first:border-t-0",
											mine && "bg-primary/[0.06]",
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
															mine && "font-medium",
														)}
													>
														{r.displayName}
														{mine && (
															<span className="ml-1 text-xs text-primary">
																you
															</span>
														)}
													</span>
													<span className="block truncate text-xs text-muted-foreground">
														@{r.username}
													</span>
												</span>
											</Link>
										</td>
										<td className="px-2 py-2.5 text-right font-mono font-medium tabular-nums">
											{r.rating}
										</td>
										<td className="px-2 py-2.5 text-right font-mono tabular-nums text-muted-foreground">
											{r.peak}
										</td>
										<td className="px-2 py-2.5 text-right font-mono tabular-nums text-muted-foreground">
											{r.races}
										</td>
										<td className="px-4 py-2.5 text-right font-mono tabular-nums">
											{r.wins}
										</td>
									</tr>
								);
							})}
						</tbody>
					</table>
				</div>
			</div>

			<aside className="order-3 space-y-4 lg:order-none lg:col-start-2 xl:col-start-auto xl:sticky xl:top-20 xl:self-start">
				<Rail title="Your rating">
					{!signedIn ? (
						<p className="text-sm text-muted-foreground">
							<Link
								href="/login?callbackURL=/leaderboard?board=races"
								className="font-medium text-foreground hover:underline"
							>
								Sign in
							</Link>{" "}
							and race to get a rating. Guests race unrated.
						</p>
					) : me ? (
						<div className="space-y-2">
							<p className="flex items-baseline gap-2">
								<Trophy className="h-5 w-5 translate-y-0.5 text-gold" />
								<span className="font-mono text-3xl tabular-nums">
									{me.rating}
								</span>
								{me.rank && (
									<span className="text-sm text-muted-foreground">
										#{me.rank} of {data?.racers}
									</span>
								)}
							</p>
							<p className="text-sm text-muted-foreground">
								{me.placed
									? `Peak ${me.peak} · ${me.races} rated races`
									: `${me.racesToPlace} more rated ${me.racesToPlace === 1 ? "race" : "races"} to appear on the board.`}
							</p>
							{me.provisional && (
								<p className="text-xs text-subtle">
									Still settling: it moves faster for your first 10 races.
								</p>
							)}
						</div>
					) : (
						<p className="text-sm text-muted-foreground">
							Guests race unrated. Create an account to get a rating.
						</p>
					)}
					<Link
						href="/typing/race"
						className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
					>
						<Zap className="h-4 w-4" /> Find a race
					</Link>
				</Rail>
				<Rail title="How rating works">
					<ul className="space-y-2.5 text-xs text-muted-foreground">
						{[
							"Everyone starts at 1000. Each race is scored against every other racer with an account: placing above them wins, below loses.",
							"Beating someone rated higher earns more than beating someone lower; losing to them costs less.",
							"A race counts as one game however many are in it. Not finishing ranks you last.",
							"Ghosts and guests never change anyone's rating.",
							"You appear on the board after 5 rated races, with a verified email.",
						].map((text) => (
							<li key={text} className="flex gap-2">
								<Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
								{text}
							</li>
						))}
					</ul>
				</Rail>
			</aside>
		</div>
	);
}

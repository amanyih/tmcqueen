"use client";

import {
	ArrowLeft,
	ArrowRight,
	Flag,
	Loader2,
	RotateCcw,
	Swords,
	Trophy,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Podium } from "@/features/shared/components/podium";
import { post } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { ordinal } from "../lib/standings";
import { WIN_RULES } from "../rules";
import type { RaceResultEntry, RaceState } from "../types";
import { Confetti } from "./confetti";
import { GhostTag } from "./ghost-tag";
import { RaceAwards } from "./race-awards";
import { formatAccuracy, RaceResults } from "./race-results";
import { racedAt } from "./race-share";
import { RatingChange } from "./rating-change";

/** How the race changed your rating, in a sentence. */
function RatingNews({ result }: { result: RaceResultEntry }) {
	const races = result.ratedRaces ?? null;
	if (result.newPeak)
		return (
			<span className="font-medium text-success">Your best rating yet.</span>
		);
	if (races === PLACEMENT_RACES)
		return (
			<span className="font-medium text-foreground">
				You&apos;re placed on the rating board.
			</span>
		);
	if (races !== null && races < PLACEMENT_RACES) {
		const left = PLACEMENT_RACES - races;
		return (
			<span>
				{left} more rated {left === 1 ? "race" : "races"} to place on the board.
			</span>
		);
	}
	return null;
}

const PLACEMENT_RACES = 5;

export function RaceFinish({
	race,
	meId,
	onRematch,
	rematching,
}: {
	race: RaceState;
	meId?: string;
	onRematch: () => void;
	rematching: boolean;
}) {
	const winner = race.results.find((r) => r.isWinner);
	const mine = race.results.find((r) => r.userId === meId);
	const iWon = !!mine && mine.isWinner;
	const total = race.results.length;
	const isHost = race.host.id === meId;
	const racing = race.participants.some((p) => p.id === meId);
	const finishers = race.results.filter((r) => r.completionTime !== null);
	const fastest = [...finishers].sort((a, b) => b.wpm - a.wpm)[0];
	const router = useRouter();
	const [challenging, setChallenging] = useState(false);
	const origin = typeof window === "undefined" ? "" : window.location.origin;

	/** A fresh lobby with this race's settings, ready to send to someone new. */
	const challenge = async () => {
		setChallenging(true);
		try {
			const next = await post<object, RaceState>("/race", {
				subMode: race.subMode,
				language: race.language,
				hasPunctuation: race.hasPunctuation,
				hasNumbers: race.hasNumbers,
				winRule: race.winRule,
				minAccuracy: race.minAccuracy,
				...(race.template ? { template: race.template } : {}),
				origin: "challenge",
			});
			const link = `${origin}/typing/race/${next.id}`;
			await navigator.clipboard.writeText(link).catch(() => {});
			toast.success("New lobby, link copied", {
				description: "Send it to someone; they can join without an account.",
			});
			router.push(`/typing/race/${next.id}?invite=1`);
		} catch (error) {
			setChallenging(false);
			toast.error("Couldn't create the lobby", {
				description: error instanceof Error ? error.message : undefined,
			});
		}
	};

	return (
		<section aria-label="Race over" className="space-y-6">
			{iWon && <Confetti />}
			<p
				className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-2xl border bg-muted/40 px-4 py-2.5 text-sm text-muted-foreground"
				data-testid="race-over"
			>
				<Flag className="h-4 w-4 text-foreground" />
				<span className="font-medium text-foreground">This race is over.</span>
				Raced {racedAt(race)} · {total} {total === 1 ? "racer" : "racers"}
				{race.rematchId ? " · a rematch is open" : ""}
			</p>
			<div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
				<div className="rounded-2xl border bg-card p-6 animate-fade-up">
					<p className="text-sm text-muted-foreground">
						Race over · {WIN_RULES[race.winRule].label}
					</p>
					<h2
						className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl"
						data-testid="winner"
					>
						{winner ? (
							<>
								<Trophy className="mr-2 inline h-7 w-7 -translate-y-0.5 text-gold" />
								{iWon ? "You won!" : `${winner.displayName} wins`}
							</>
						) : race.results.some((r) => r.completionTime !== null) ? (
							race.results[0]?.ghost ? (
								`${race.results[0].displayName}'s ghost wins`
							) : (
								"Solo run finished"
							)
						) : (
							"Nobody crossed the line"
						)}
					</h2>
					{!winner && race.results.length === 1 && (
						<p className="mt-1 text-sm text-muted-foreground">
							Wins need someone to beat: another racer or a ghost.
						</p>
					)}
					{winner && (
						<p className="mt-1 font-mono text-sm text-muted-foreground">
							{Math.round(winner.wpm)} wpm · {formatAccuracy(winner.accuracy)} ·{" "}
							{((winner.completionTime ?? 0) / 1000).toFixed(1)}s · score{" "}
							{Math.round(winner.score)}
						</p>
					)}
					<Podium
						className="mt-8"
						places={finishers.slice(0, 3).map((r) => ({
							id: r.userId,
							name: r.displayName,
							avatar: r.avatar,
							href:
								r.ghost || r.guest || !r.username ? null : `/u/${r.username}`,
							value: Math.round(r.wpm),
							unit: "wpm",
							detail: formatAccuracy(r.accuracy),
							tag: r.ghost ? (
								<GhostTag />
							) : r.userId === meId ? (
								"you"
							) : undefined,
							badge:
								r.rating != null ? (
									<span className="inline-flex items-center gap-1 text-muted-foreground">
										<span className="font-mono">{r.rating}</span>
										<RatingChange change={r.ratingChange} />
									</span>
								) : undefined,
							me: r.userId === meId,
							faded: r.ghost,
						}))}
					/>
					<dl className="mt-6 grid grid-cols-2 gap-3 border-t pt-4 sm:grid-cols-4">
						{[
							["finished", `${finishers.length}/${total}`],
							["fastest", fastest ? `${Math.round(fastest.wpm)} wpm` : "–"],
							[
								"avg accuracy",
								finishers.length
									? formatAccuracy(
											finishers.reduce((n, r) => n + r.accuracy, 0) /
												finishers.length,
										)
									: "–",
							],
							["length", `${race.subMode} words`],
						].map(([label, value]) => (
							<div key={label}>
								<dt className="text-[11px] uppercase tracking-wider text-subtle">
									{label}
								</dt>
								<dd className="font-mono text-base tabular-nums">{value}</dd>
							</div>
						))}
					</dl>
				</div>

				{mine ? (
					<div
						className={cn(
							"flex flex-col rounded-2xl border bg-card p-6 animate-fade-up",
							iWon && "border-gold/40 bg-gold/[0.05]",
						)}
						data-testid="my-placement"
					>
						<p className="text-sm text-muted-foreground">Your result</p>
						<p className="mt-1 text-3xl font-semibold tracking-tight">
							{mine.completionTime === null
								? "Did not finish"
								: `${ordinal(mine.rank)} of ${total}`}
						</p>
						<dl className="mt-4 grid grid-cols-4 gap-3">
							{[
								["wpm", Math.round(mine.wpm)],
								[
									"accuracy",
									mine.completionTime === null
										? "–"
										: formatAccuracy(mine.accuracy),
								],
								["mistakes", mine.mistakes],
								[
									"time",
									mine.completionTime === null
										? "–"
										: `${(mine.completionTime / 1000).toFixed(1)}s`,
								],
							].map(([label, value]) => (
								<div key={label}>
									<dt className="text-[11px] uppercase tracking-wider text-subtle">
										{label}
									</dt>
									<dd className="font-mono text-lg tabular-nums">{value}</dd>
								</div>
							))}
						</dl>
						{mine.rating != null ? (
							<div
								className={cn(
									"mt-5 rounded-xl border p-4",
									mine.newPeak && "border-success/40 bg-success/[0.05]",
								)}
								data-testid="my-rating"
							>
								<p className="text-[11px] uppercase tracking-wider text-subtle">
									Race rating
								</p>
								<p className="mt-1 flex items-baseline gap-3">
									<span className="font-mono text-4xl tabular-nums">
										{mine.rating}
									</span>
									<RatingChange
										change={mine.ratingChange}
										className="text-lg"
									/>
								</p>
								<p className="mt-1 text-sm text-muted-foreground">
									<RatingNews result={mine} />{" "}
									<Link
										href="/leaderboard?board=races"
										className="underline underline-offset-2 hover:text-foreground"
									>
										Rating board
									</Link>
								</p>
							</div>
						) : (
							<p className="mt-5 text-sm text-muted-foreground">
								{mine.guest
									? "Racers with an account get a race rating."
									: "Unrated race: ratings need two racers with accounts."}
							</p>
						)}
					</div>
				) : (
					<div className="flex items-center rounded-2xl border border-dashed p-6 text-sm text-muted-foreground">
						You watched this race.
					</div>
				)}
			</div>

			<div className="rounded-2xl border bg-card p-5">
				<RaceResults results={race.results} meId={meId} />
			</div>

			<RaceAwards
				results={race.results}
				participants={race.participants}
				meId={meId}
			/>

			<div className="flex flex-wrap items-center gap-2 rounded-2xl border bg-card px-4 py-3">
				{race.rematchId ? (
					<Button asChild>
						<Link href={`/typing/race/${race.rematchId}`}>
							Join the rematch <ArrowRight className="ml-2 h-4 w-4" />
						</Link>
					</Button>
				) : isHost ? (
					<Button onClick={onRematch} disabled={rematching}>
						{rematching ? (
							<Loader2 className="mr-2 h-4 w-4 animate-spin" />
						) : (
							<RotateCcw className="mr-2 h-4 w-4" />
						)}
						Rematch
					</Button>
				) : racing ? (
					<p className="flex items-center gap-2 text-sm text-muted-foreground">
						<Loader2 className="h-4 w-4 animate-spin" /> Waiting for the host to
						start a rematch…
					</p>
				) : null}
				<Button variant="outline" onClick={challenge} disabled={challenging}>
					{challenging ? (
						<Loader2 className="mr-2 h-4 w-4 animate-spin" />
					) : (
						<Swords className="mr-2 h-4 w-4" />
					)}
					Challenge someone
				</Button>
				<Button variant="outline" asChild className="ml-auto">
					<Link href="/typing/race">
						<ArrowLeft className="mr-2 h-4 w-4" /> Back to races
					</Link>
				</Button>
			</div>
		</section>
	);
}

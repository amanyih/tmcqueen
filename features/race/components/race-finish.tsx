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
import { RacerAvatar } from "./racer-avatar";
import { RatingChange } from "./rating-change";

const podiumOrder = [1, 0, 2]; // 2nd, 1st, 3rd
const podiumHeight = ["h-28", "h-20", "h-14"];
const podiumTone = [
	"bg-gold/15 text-gold",
	"bg-silver/15 text-silver",
	"bg-bronze/15 text-bronze",
];

function Podium({ results }: { results: RaceResultEntry[] }) {
	const top = results.filter((r) => r.completionTime !== null).slice(0, 3);
	return (
		<ol className="flex items-end justify-center gap-3" aria-label="Podium">
			{podiumOrder.map((index) => {
				const r = top[index];
				if (!r) return <li key={index} className="w-24 sm:w-28" aria-hidden />;
				return (
					<li
						key={r.userId}
						className="flex w-24 flex-col items-center gap-2 animate-pop-in sm:w-28"
						style={{ animationDelay: `${(2 - index) * 120}ms` }}
					>
						<RacerAvatar
							racer={r}
							className={cn(
								"h-10 w-10",
								index === 0 && "h-12 w-12 ring-2 ring-gold/60",
								r.ghost && "opacity-50 grayscale",
							)}
						/>
						<span className="w-full truncate text-center text-sm font-medium">
							{r.displayName}
						</span>
						{r.ghost && <GhostTag />}
						<span className="font-mono text-xs text-muted-foreground">
							{Math.round(r.wpm)} wpm
						</span>
						<div
							className={cn(
								"flex w-full items-start justify-center rounded-t-lg pt-2 font-mono text-lg font-semibold",
								podiumHeight[index],
								podiumTone[index],
							)}
						>
							{index + 1}
						</div>
					</li>
				);
			})}
		</ol>
	);
}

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
			<div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
				<div className="rounded-2xl border bg-card p-6 animate-fade-up">
					<p className="text-sm text-muted-foreground">
						Race over · {WIN_RULES[race.winRule].label}
					</p>
					<h2
						className="mt-1 text-3xl font-semibold tracking-tight"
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
					<dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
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
								<dd className="font-mono text-lg tabular-nums">{value}</dd>
							</div>
						))}
					</dl>
				</div>

				{mine ? (
					<div
						className={cn(
							"rounded-2xl border bg-card p-6 animate-fade-up",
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
						{mine.rating != null && (
							<p
								className="mt-1 flex items-center gap-2 text-sm text-muted-foreground"
								data-testid="my-rating"
							>
								Rating{" "}
								<span className="font-mono text-foreground">{mine.rating}</span>
								<RatingChange change={mine.ratingChange} />
							</p>
						)}
						<dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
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
					</div>
				) : (
					<div className="flex items-center rounded-2xl border border-dashed p-6 text-sm text-muted-foreground">
						You watched this race.
					</div>
				)}
			</div>

			<div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
				<div className="rounded-2xl border bg-card p-5">
					<Podium results={race.results} />
				</div>
				<div className="rounded-2xl border bg-card p-5">
					<RaceResults results={race.results} meId={meId} />
				</div>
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

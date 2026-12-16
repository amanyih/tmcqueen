"use client";

import Link from "next/link";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { ordinal } from "../lib/standings";
import type { RaceResultEntry } from "../types";
import { GhostTag } from "./ghost-tag";
import { RacerAvatar } from "./racer-avatar";
import { RatingChange } from "./rating-change";

const placeTone = ["text-gold", "text-silver", "text-bronze"];
const PAGE = 20;

/** One decimal so a single typo never rounds up to a perfect 100%. */
export const formatAccuracy = (accuracy: number) =>
	`${accuracy >= 100 ? 100 : (Math.floor(accuracy * 10) / 10).toFixed(1)}%`;

/** Full standings, including racers who did not finish. */
export function RaceResults({
	results,
	meId,
}: {
	results: RaceResultEntry[];
	meId?: string;
}) {
	// Big races: the first 20, plus your row if you're further down.
	const [all, setAll] = useState(false);
	const rated = results.some((r) => r.ratingChange != null);
	const mine = results.find((r) => r.userId === meId);
	const top = results.slice(0, PAGE);
	const shown =
		all || results.length <= PAGE
			? results
			: mine && !top.includes(mine)
				? [...top, mine]
				: top;
	return (
		<div className="overflow-x-auto">
			<table className="w-full text-sm" aria-label="Race results">
				<thead className="text-left text-xs text-muted-foreground">
					<tr className="border-b">
						<th className="py-2 pr-3 font-normal">Place</th>
						<th className="py-2 font-normal">Racer</th>
						<th className="py-2 text-right font-normal">Score</th>
						<th className="py-2 text-right font-normal">WPM</th>
						<th className="py-2 text-right font-normal">Accuracy</th>
						<th className="py-2 text-right font-normal">Mistakes</th>
						<th className="py-2 text-right font-normal">Time</th>
						{rated && (
							<th className="py-2 pl-3 text-right font-normal">Rating</th>
						)}
					</tr>
				</thead>
				<tbody>
					{shown.map((result) => {
						const dnf = result.completionTime === null;
						const me = result.userId === meId;
						return (
							<tr
								key={result.userId}
								className={cn(
									"border-b last:border-0",
									me && "bg-primary/[0.05]",
								)}
							>
								<td
									className={cn(
										"py-2.5 pr-3 font-mono tabular-nums",
										dnf
											? "text-subtle"
											: (placeTone[result.rank - 1] ?? "text-muted-foreground"),
									)}
								>
									{dnf ? "DNF" : ordinal(result.rank)}
								</td>
								<td className="py-2.5">
									{(() => {
										const inner = (
											<>
												<RacerAvatar
													racer={result}
													className={cn(
														"h-6 w-6",
														result.ghost && "opacity-50 grayscale",
													)}
												/>
												<span className={cn(me && "font-medium")}>
													{result.displayName}
												</span>
												{result.ghost && <GhostTag />}
												{result.guest && (
													<span className="text-xs text-subtle">guest</span>
												)}
												{me && <span className="text-xs text-subtle">you</span>}
											</>
										);
										return result.guest ? (
											<span className="flex items-center gap-2">{inner}</span>
										) : (
											<Link
												href={`/u/${result.username || result.userId}`}
												className="flex items-center gap-2 hover:underline"
											>
												{inner}
											</Link>
										);
									})()}
								</td>
								<td className="py-2.5 text-right font-mono font-medium tabular-nums">
									{dnf ? "–" : Math.round(result.score)}
								</td>
								<td className="py-2.5 text-right font-mono tabular-nums">
									{Math.round(result.wpm)}
								</td>
								<td className="py-2.5 text-right font-mono tabular-nums">
									{dnf ? "–" : formatAccuracy(result.accuracy)}
								</td>
								<td className="py-2.5 text-right font-mono tabular-nums text-muted-foreground">
									{dnf || result.ghost ? "–" : result.mistakes}
								</td>
								<td className="py-2.5 text-right font-mono tabular-nums text-muted-foreground">
									{result.completionTime === null
										? "–"
										: `${(result.completionTime / 1000).toFixed(1)}s`}
								</td>
								{rated && (
									<td className="py-2.5 pl-3 text-right text-xs">
										{result.rating != null ? (
											<span className="inline-flex items-center gap-1.5">
												<span className="font-mono tabular-nums text-muted-foreground">
													{result.rating}
												</span>
												<RatingChange change={result.ratingChange} />
											</span>
										) : (
											<span className="text-subtle">–</span>
										)}
									</td>
								)}
							</tr>
						);
					})}
				</tbody>
			</table>
			{results.length > PAGE && (
				<button
					type="button"
					onClick={() => setAll((a) => !a)}
					className="mt-2 w-full rounded-lg py-2 text-sm text-muted-foreground hover:bg-accent hover:text-foreground"
				>
					{all ? "Show the top 20" : `Show all ${results.length} racers`}
				</button>
			)}
		</div>
	);
}

import { Sigma } from "lucide-react";
import { cn } from "@/lib/utils";
import { ordinal } from "../lib/standings";
import type { RaceResultEntry } from "../types";
import { formatAccuracy } from "./race-results";

/**
 * Explains how the winner was picked, with each finisher's numbers plugged
 * into the formula.
 */
export function RaceScoring({
	results,
	meId,
}: {
	results: RaceResultEntry[];
	meId?: string;
}) {
	const finishers = results.filter((r) => r.completionTime !== null);
	return (
		<section
			aria-label="How the winner is decided"
			className="space-y-5 rounded-2xl border bg-card p-5"
		>
			<div className="flex items-center gap-2">
				<span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/15 text-primary">
					<Sigma className="h-4 w-4" />
				</span>
				<h3 className="text-sm font-semibold">How the winner is decided</h3>
			</div>

			<div className="rounded-xl bg-surface p-4 font-mono text-sm">
				<p>
					score = <span className="text-primary">net wpm</span> ×{" "}
					<span className="text-gold">accuracy²</span>
				</p>
				<ul className="mt-3 space-y-1 font-sans text-xs text-muted-foreground">
					<li>
						<span className="text-foreground">net wpm</span> — only correct
						characters count, ÷ 5 per minute.
					</li>
					<li>
						<span className="text-foreground">accuracy</span> — correct
						characters ÷ (text + every mistake made, fixed or not).
					</li>
					<li>Squared, so a mistake always costs more than it saves.</li>
					<li>Ties: higher accuracy, then the faster finish.</li>
				</ul>
			</div>

			<ol className="space-y-2" aria-label="Scores">
				{finishers.map((r) => (
					<li
						key={r.userId}
						className={cn(
							"rounded-lg px-3 py-2 text-xs",
							r.userId === meId ? "bg-primary/[0.08]" : "bg-surface/60",
						)}
					>
						<div className="flex items-baseline justify-between gap-2">
							<span className="truncate text-sm font-medium">
								<span className="mr-1.5 font-mono text-subtle">
									{ordinal(r.rank)}
								</span>
								{r.displayName}
							</span>
							<span className="font-mono text-sm tabular-nums">
								{Math.round(r.score)}
							</span>
						</div>
						<p className="mt-0.5 font-mono text-muted-foreground tabular-nums">
							{Math.round(r.wpm)} × {formatAccuracy(r.accuracy)}² · {r.mistakes}{" "}
							{r.mistakes === 1 ? "mistake" : "mistakes"}
						</p>
					</li>
				))}
				{finishers.length === 0 && (
					<li className="text-sm text-muted-foreground">
						Nobody finished this race.
					</li>
				)}
			</ol>
		</section>
	);
}

import { cn } from "@/lib/utils";
import { ordinal } from "../lib/standings";
import { WIN_RULES, type WinRule } from "../rules";
import type { RaceResultEntry } from "../types";
import { formatAccuracy } from "./race-results";

function Formula({
	rule,
	minAccuracy,
}: {
	rule: WinRule;
	minAccuracy: number;
}) {
	if (rule === "FIRST_PAST_POST") {
		return (
			<p>
				first across with{" "}
				<span className="text-gold">accuracy ≥ {minAccuracy}%</span>
			</p>
		);
	}
	if (rule === "PRECISION") {
		return (
			<p>
				<span className="text-gold">accuracy</span>, then{" "}
				<span className="text-primary">net wpm</span>
			</p>
		);
	}
	if (rule === "SPEED") {
		return (
			<p>
				<span className="text-primary">net wpm</span>, then{" "}
				<span className="text-gold">accuracy</span>
			</p>
		);
	}
	return (
		<p>
			score = <span className="text-primary">net wpm</span> ×{" "}
			<span className="text-gold">accuracy²</span>
		</p>
	);
}

function Line({
	r,
	rule,
	minAccuracy,
}: {
	r: RaceResultEntry;
	rule: WinRule;
	minAccuracy: number;
}) {
	const time = `${((r.completionTime ?? 0) / 1000).toFixed(1)}s`;
	const acc = formatAccuracy(r.accuracy);
	switch (rule) {
		case "FIRST_PAST_POST":
			return (
				<>
					{time} · {acc}{" "}
					{r.accuracy >= minAccuracy ? (
						<span className="text-emerald-600 dark:text-emerald-400">
							✓ counts
						</span>
					) : (
						<span className="text-error">below {minAccuracy}%</span>
					)}
				</>
			);
		case "PRECISION":
			return (
				<>
					{acc} · {Math.round(r.wpm)} wpm · {time}
				</>
			);
		case "SPEED":
			return (
				<>
					{Math.round(r.wpm)} wpm · {acc}
				</>
			);
		default:
			return (
				<>
					{Math.round(r.wpm)} × {acc}² = {Math.round(r.score)}
				</>
			);
	}
}

/** How the winner was picked under this race's rule, with everyone's numbers. */
export function RaceScoring({
	results,
	meId,
	rule = "SCORE",
	minAccuracy = 90,
}: {
	results: RaceResultEntry[];
	meId?: string;
	rule?: WinRule;
	minAccuracy?: number;
}) {
	const finishers = results.filter((r) => r.completionTime !== null);
	const meta = WIN_RULES[rule];
	const Icon = meta.icon;
	return (
		<section
			aria-label="How the winner is decided"
			className="space-y-4 rounded-2xl border bg-card p-4"
		>
			<h2 className="flex items-center gap-2 text-xs uppercase tracking-wider text-subtle">
				<Icon className="h-3.5 w-3.5 text-primary" /> How the winner is decided
			</h2>
			<div className="rounded-xl bg-surface p-3 font-mono text-sm">
				<p className="mb-1 font-sans text-xs font-medium text-foreground">
					{meta.label}
				</p>
				<Formula rule={rule} minAccuracy={minAccuracy} />
				<p className="mt-2 font-sans text-xs leading-relaxed text-muted-foreground">
					{meta.explain}
				</p>
			</div>
			<ol className="space-y-1.5" aria-label="Deciding numbers">
				{finishers.map((r) => (
					<li
						key={r.userId}
						className={cn(
							"rounded-lg px-2.5 py-1.5 text-xs",
							r.userId === meId ? "bg-primary/[0.08]" : "bg-surface/60",
						)}
					>
						<p className="flex items-baseline justify-between gap-2">
							<span className="truncate text-sm font-medium">
								<span className="mr-1.5 font-mono text-subtle">
									{ordinal(r.rank)}
								</span>
								{r.ghost ? `${r.displayName}'s ghost` : r.displayName}
							</span>
							<span className="shrink-0 text-muted-foreground">
								{r.ghost
									? "replay"
									: `${r.mistakes} ${r.mistakes === 1 ? "mistake" : "mistakes"}`}
							</span>
						</p>
						<p className="mt-0.5 font-mono tabular-nums text-muted-foreground">
							<Line r={r} rule={rule} minAccuracy={minAccuracy} />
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

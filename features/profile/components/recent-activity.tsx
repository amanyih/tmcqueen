import Link from "next/link";
import { testLabel } from "../format";
import type { PracticeResult, RaceHistoryRow } from "../types";

export function RecentPractice({ results }: { results: PracticeResult[] }) {
	if (results.length === 0) {
		return (
			<p className="text-sm text-muted-foreground">
				No saved tests yet.{" "}
				<Link href="/typing/practice" className="underline">
					Start practising
				</Link>
			</p>
		);
	}
	return (
		<ul className="space-y-3">
			{results.map((result) => (
				<li key={result.id} className="flex items-center justify-between gap-2">
					<div>
						<p className="font-mono tabular-nums">
							{Math.round(result.wpm)} WPM
						</p>
						<p className="text-xs text-muted-foreground">
							{testLabel(result.mode, result.submode)} · {result.testLanguage} ·{" "}
							{new Date(result.createdAt).toLocaleDateString()}
						</p>
					</div>
					<span className="font-mono text-xs text-muted-foreground">
						{result.accuracy.toFixed(1)}%
					</span>
				</li>
			))}
		</ul>
	);
}

export function RecentRaces({ races }: { races: RaceHistoryRow[] }) {
	if (races.length === 0) {
		return (
			<p className="text-sm text-muted-foreground">
				No races yet.{" "}
				<Link href="/typing/race" className="underline">
					Find a race
				</Link>
			</p>
		);
	}
	return (
		<ul className="space-y-3">
			{races.map((race) => (
				<li key={race.id}>
					<Link
						href={`/typing/race/${race.race.id}`}
						className="flex items-center justify-between gap-2 hover:text-foreground"
					>
						<span className="truncate">{race.race.name}</span>
						<span className="shrink-0 font-mono text-xs text-muted-foreground">
							{race.completionTime === null
								? "DNF"
								: `#${race.rank}/${race.race.racers} · ${Math.round(race.wpm)} wpm`}
						</span>
					</Link>
				</li>
			))}
		</ul>
	);
}

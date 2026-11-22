import { Medal, Trophy } from "lucide-react";
import { cn } from "@/lib/utils";
import type { RaceResultEntry } from "../types";
import { RacerAvatar } from "./racer-avatar";

const medal = ["text-yellow-500", "text-slate-400", "text-amber-700"];

/** One decimal so a single typo never rounds up to a perfect 100%. */
export const formatAccuracy = (accuracy: number) =>
	`${accuracy >= 100 ? 100 : (Math.floor(accuracy * 10) / 10).toFixed(1)}%`;

export function RaceResults({
	results,
	meId,
}: {
	results: RaceResultEntry[];
	meId?: string;
}) {
	return (
		<div className="overflow-x-auto">
			<table className="w-full text-sm" aria-label="Race results">
				<thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
					<tr>
						<th className="py-2 pr-2">#</th>
						<th className="py-2">Racer</th>
						<th className="py-2 text-right">WPM</th>
						<th className="py-2 text-right">Accuracy</th>
						<th className="py-2 text-right">Time</th>
					</tr>
				</thead>
				<tbody>
					{results.map((result) => {
						const dnf = result.completionTime === null;
						return (
							<tr
								key={result.userId}
								className={cn(
									"border-t border-border",
									result.userId === meId && "bg-primary/5",
								)}
							>
								<td className="py-2 pr-2 font-semibold tabular-nums">
									{!dnf && result.rank <= 3 ? (
										result.isWinner ? (
											<Trophy
												className={cn("h-4 w-4", medal[0])}
												aria-label="1st"
											/>
										) : (
											<Medal
												className={cn("h-4 w-4", medal[result.rank - 1])}
												aria-label={`${result.rank}th`}
											/>
										)
									) : (
										result.rank
									)}
								</td>
								<td className="py-2">
									<span className="flex items-center gap-2">
										<RacerAvatar racer={result} className="h-6 w-6" />
										{result.displayName}
										{result.userId === meId && (
											<span className="text-xs text-muted-foreground">
												(you)
											</span>
										)}
									</span>
								</td>
								<td className="py-2 text-right tabular-nums">
									{Math.round(result.wpm)}
								</td>
								<td className="py-2 text-right tabular-nums">
									{dnf ? "–" : formatAccuracy(result.accuracy)}
								</td>
								<td className="py-2 text-right tabular-nums">
									{result.completionTime === null
										? "DNF"
										: `${(result.completionTime / 1000).toFixed(1)}s`}
								</td>
							</tr>
						);
					})}
				</tbody>
			</table>
		</div>
	);
}

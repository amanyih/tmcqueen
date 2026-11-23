import { languages } from "@/features/practice/search-params";
import { testLabel } from "../format";
import type { PersonalBestRow } from "../types";

export function PersonalBests({ rows }: { rows: PersonalBestRow[] }) {
	if (rows.length === 0) {
		return (
			<p className="text-sm text-muted-foreground">
				Finish a test to set a personal best.
			</p>
		);
	}
	const sorted = [...rows].sort(
		(a, b) =>
			a.mode.localeCompare(b.mode) ||
			a.testLanguage.localeCompare(b.testLanguage) ||
			a.submode - b.submode,
	);
	return (
		<table className="w-full text-sm" aria-label="Personal bests">
			<thead className="text-left text-xs uppercase tracking-wide text-muted-foreground">
				<tr>
					<th className="py-2">Test</th>
					<th className="py-2">Language</th>
					<th className="py-2 text-right">WPM</th>
					<th className="py-2 text-right">Accuracy</th>
				</tr>
			</thead>
			<tbody>
				{sorted.map((row) => (
					<tr
						key={`${row.mode}-${row.submode}-${row.testLanguage}`}
						className="border-t border-border"
					>
						<td className="py-2">{testLabel(row.mode, row.submode)}</td>
						<td className="py-2">
							{languages.find((l) => l.value === row.testLanguage)?.label ??
								row.testLanguage}
						</td>
						<td className="py-2 text-right font-semibold tabular-nums">
							{Math.round(row.wpm)}
						</td>
						<td className="py-2 text-right tabular-nums">
							{row.accuracy.toFixed(1)}%
						</td>
					</tr>
				))}
			</tbody>
		</table>
	);
}

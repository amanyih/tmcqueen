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
		<ul
			className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4"
			aria-label="Personal bests"
		>
			{sorted.map((row) => (
				<li
					key={`${row.mode}-${row.submode}-${row.testLanguage}`}
					className="rounded-xl bg-surface px-3.5 py-3"
				>
					<p className="text-xs text-muted-foreground">
						{testLabel(row.mode, row.submode)} ·{" "}
						{languages.find((l) => l.value === row.testLanguage)?.label ??
							row.testLanguage}
					</p>
					<p className="mt-1 font-mono text-2xl tabular-nums">
						{Math.round(row.wpm)}
						<span className="ml-1 text-xs text-muted-foreground">wpm</span>
					</p>
					<p className="text-xs text-subtle">{row.accuracy.toFixed(1)}% acc</p>
				</li>
			))}
		</ul>
	);
}

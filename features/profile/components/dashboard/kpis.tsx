import { ArrowDownRight, ArrowUpRight, Flame } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Dashboard } from "../../dashboard-types";
import { formatDuration } from "../../format";

function Delta({
	now,
	before,
	unit = "",
}: {
	now: number | null;
	before: number | null;
	unit?: string;
}) {
	if (now === null || before === null) return null;
	const d = Math.round((now - before) * 10) / 10;
	if (Math.abs(d) < 0.1) return null;
	const up = d > 0;
	const Icon = up ? ArrowUpRight : ArrowDownRight;
	return (
		<span
			className={cn(
				"inline-flex items-center text-xs",
				up ? "text-emerald-600 dark:text-emerald-400" : "text-error",
			)}
			title="Compared with the period before"
		>
			<Icon className="h-3.5 w-3.5" aria-hidden />
			<span className="sr-only">{up ? "up" : "down"}</span>
			{Math.abs(d)}
			{unit}
		</span>
	);
}

function Tile({
	label,
	value,
	sub,
	delta,
}: {
	label: string;
	value: React.ReactNode;
	sub?: React.ReactNode;
	delta?: React.ReactNode;
}) {
	return (
		<div className="rounded-2xl border bg-card p-4">
			<dt className="text-[11px] uppercase tracking-wider text-subtle">
				{label}
			</dt>
			<dd className="mt-1 flex items-baseline gap-2">
				<span className="font-mono text-2xl tabular-nums">{value}</span>
				{delta}
			</dd>
			{sub && <p className="mt-1 text-xs text-muted-foreground">{sub}</p>}
		</div>
	);
}

const fmt = (n: number | null, digits = 0) =>
	n === null ? "–" : n.toFixed(digits);

/** Headline numbers for the selected range, with change vs the period before. */
export function Kpis({
	data,
	rangeLabel,
}: {
	data: Dashboard;
	rangeLabel: string;
}) {
	const k = data.kpis;
	return (
		<dl className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
			<Tile
				label="avg speed"
				value={
					<>
						{fmt(k.avgWpm)}
						<span className="ml-1 text-sm text-muted-foreground">wpm</span>
					</>
				}
				delta={<Delta now={k.avgWpm} before={k.prevAvgWpm} />}
				sub={`7d ${fmt(k.avg7)} · 30d ${fmt(k.avg30)} · all ${fmt(k.avgAll)}`}
			/>
			<Tile
				label="best speed"
				value={
					<>
						{fmt(k.bestWpm)}
						<span className="ml-1 text-sm text-muted-foreground">wpm</span>
					</>
				}
				sub={`All-time best ${fmt(k.bestAll)} wpm`}
			/>
			<Tile
				label="accuracy"
				value={k.avgAccuracy === null ? "–" : `${k.avgAccuracy.toFixed(1)}%`}
				delta={
					<Delta now={k.avgAccuracy} before={k.prevAvgAccuracy} unit="%" />
				}
				sub={
					k.avgConsistency === null
						? "Raw speed –"
						: `Consistency ${Math.round(k.avgConsistency)}% · raw ${fmt(k.avgRaw)}`
				}
			/>
			<Tile
				label="practice"
				value={k.tests}
				delta={
					<Delta
						now={k.tests}
						before={data.range === "all" ? null : k.prevTests}
					/>
				}
				sub={`${formatDuration(k.timeMs)} typing · ${rangeLabel}`}
			/>
			<Tile
				label="streak"
				value={
					<span className="inline-flex items-center gap-1.5">
						<Flame
							className={cn(
								"h-5 w-5",
								k.currentStreak ? "text-primary" : "text-subtle",
							)}
							aria-hidden
						/>
						{k.currentStreak}
					</span>
				}
				sub={`Longest ${k.longestStreak} · ${k.activeDays} active days`}
			/>
		</dl>
	);
}

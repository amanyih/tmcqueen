import type { ReactNode } from "react";

/** One figure in a board's stat row (typists, top speed, your rank…). */
export function BoardStat({
	label,
	value,
	sub,
}: {
	label: string;
	value: ReactNode;
	sub?: string;
}) {
	return (
		<div className="rounded-2xl border bg-card p-4">
			<dt className="text-[11px] uppercase tracking-wider text-subtle">
				{label}
			</dt>
			<dd className="mt-1 font-mono text-2xl tabular-nums">{value}</dd>
			{sub && (
				<dd className="mt-0.5 truncate text-xs text-muted-foreground">{sub}</dd>
			)}
		</div>
	);
}

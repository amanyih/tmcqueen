import { cn } from "@/lib/utils";
import { gapToLeader, ordinal, type Standing } from "../lib/standings";

/** "P2 / 4" with the gap to the leader; flips to a placement once you finish. */
export function LivePosition({
	rows,
	meId,
	started,
}: {
	rows: Standing[];
	meId?: string;
	/** Before the start everyone is level; there's no position yet. */
	started: boolean;
}) {
	const me = rows.find((r) => r.racer.id === meId);
	if (!me) return null;
	if (!started) {
		return (
			<span className="text-lg font-medium text-muted-foreground">
				On your marks…
			</span>
		);
	}
	const gap = gapToLeader(rows, meId);
	const place = me.finished ? me.racer.place : null;
	const finished = place !== null;

	return (
		<div className="flex items-baseline gap-3" aria-live="polite">
			<span
				key={finished ? "done" : me.rank}
				className={cn(
					"font-mono text-5xl font-semibold tabular-nums animate-pop-in",
					me.rank === 1
						? "text-primary [text-shadow:0_0_24px_hsl(var(--primary)/0.6)]"
						: "text-foreground",
				)}
				data-testid="live-position"
			>
				{place !== null ? ordinal(place) : `P${me.rank}`}
				<span className="text-base font-normal text-subtle">
					{" "}
					/ {rows.length}
				</span>
			</span>
			{!finished && gap && (
				<span className="text-sm text-muted-foreground">
					{gap.chars === 0
						? "neck and neck"
						: gap.leading
							? `leading by ${gap.chars} chars`
							: `${gap.chars} chars behind the leader`}
				</span>
			)}
		</div>
	);
}

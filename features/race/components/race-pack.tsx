"use client";

import { cn } from "@/lib/utils";
import type { Standing } from "../lib/standings";
import { racerLabel } from "./ghost-tag";

/**
 * The whole field on one strip: a dot per racer at their progress, yours
 * larger and in the accent color. Used when there are too many for lanes.
 */
export function RacePack({
	rows,
	meId,
	className,
}: {
	rows: Standing[];
	meId?: string;
	className?: string;
}) {
	const mine = rows.find((r) => r.racer.id === meId);
	const finished = rows.filter((r) => r.finished).length;
	return (
		<div className={cn("space-y-1.5", className)}>
			<div className="flex items-baseline justify-between text-xs text-muted-foreground">
				<span>
					All {rows.length} racers
					{finished > 0 && ` · ${finished} finished`}
				</span>
				{mine && (
					<span className="font-mono tabular-nums">
						you: P{mine.rank}/{rows.length}
					</span>
				)}
			</div>
			<div
				role="img"
				aria-label={`The field: ${rows.length} racers${mine ? `, you are ${mine.rank} of ${rows.length}` : ""}`}
				className="relative h-8 rounded-full border bg-muted/40"
			>
				<div
					aria-hidden
					className="absolute inset-y-1 right-2 w-2 rounded-sm opacity-60 [background:repeating-conic-gradient(hsl(var(--foreground))_0_25%,transparent_0_50%)_0_0/4px_4px]"
				/>
				{rows.map((r, i) => {
					const me = r.racer.id === meId;
					// Spread dots vertically so a bunched pack stays readable.
					const lane = (i % 5) - 2;
					return (
						<span
							key={r.racer.id}
							title={`${racerLabel(r.racer)} · P${r.rank} · ${Math.round(r.wpm)} wpm`}
							className={cn(
								"absolute top-1/2 rounded-full transition-[left] duration-200 ease-out",
								me
									? "z-10 h-3.5 w-3.5 bg-primary ring-2 ring-background"
									: r.finished
										? "h-2 w-2 bg-foreground/70"
										: "h-2 w-2 bg-foreground/35",
							)}
							style={{
								left: `calc(0.75rem + (100% - 1.75rem) * ${r.percent / 100})`,
								transform: `translate(-50%, calc(-50% + ${me ? 0 : lane * 3}px))`,
							}}
						/>
					);
				})}
			</div>
		</div>
	);
}

import { Flag, WifiOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { ordinal, type Standing } from "../lib/standings";
import { GhostTag } from "./ghost-tag";
import { RacerAvatar } from "./racer-avatar";

type Props = {
	/** Lanes in a stable order (participants order); ranks come from standings. */
	lanes: Standing[];
	meId?: string;
	started?: boolean;
};

const placeTone = ["text-gold", "text-silver", "text-bronze"];

/** One lane per racer: a car (avatar) sliding toward the flag. */
export function RaceTrack({ lanes, meId, started = true }: Props) {
	return (
		<ul className="space-y-1" aria-label="Race track">
			{lanes.map(({ racer, percent, wpm, rank, finished }) => {
				const me = racer.id === meId;
				return (
					<li
						key={racer.id}
						data-testid={`lane-${racer.displayName}`}
						className={cn(
							"grid grid-cols-[2.25rem_minmax(0,1fr)_3.5rem] items-center gap-x-3 gap-y-0.5 rounded-lg px-2 py-2 sm:grid-cols-[2.25rem_minmax(0,9rem)_1fr_3.5rem] sm:gap-3",
							me && "bg-primary/[0.06]",
						)}
					>
						<span
							className={cn(
								"font-mono text-sm tabular-nums",
								finished
									? (placeTone[(racer.place ?? 9) - 1] ?? "text-foreground")
									: started && rank <= 3
										? `${placeTone[rank - 1]} font-semibold`
										: "text-subtle",
							)}
							title={
								finished
									? `Finished ${ordinal(racer.place ?? rank)}`
									: `Position ${rank}`
							}
						>
							{finished
								? ordinal(racer.place ?? rank)
								: started
									? `P${rank}`
									: "–"}
						</span>
						<span
							className={cn(
								"flex min-w-0 items-center gap-1.5 truncate text-sm",
								me ? "font-medium text-foreground" : "text-muted-foreground",
							)}
						>
							<span className="truncate">{racer.displayName}</span>
							{racer.ghost && <GhostTag />}
							{me && <span className="text-xs text-subtle">you</span>}
							{!racer.connected && (
								<WifiOff
									className="h-3 w-3 shrink-0 text-subtle"
									aria-label="disconnected"
								/>
							)}
						</span>
						<div className="relative col-span-3 row-start-2 mr-3 h-7 sm:col-span-1 sm:row-start-auto sm:mr-0">
							<div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-border" />
							<div
								className={cn(
									"absolute left-0 top-1/2 -translate-y-1/2 rounded-full transition-[width] duration-200 ease-out",
									me
										? "h-[3px] bg-gradient-to-r from-primary/0 via-primary/60 to-primary shadow-[0_0_12px_hsl(var(--primary)/0.7)]"
										: "h-[2px] bg-gradient-to-r from-foreground/0 to-foreground/50",
								)}
								style={{ width: `${percent}%` }}
								role="progressbar"
								aria-valuenow={Math.round(percent)}
								aria-valuemin={0}
								aria-valuemax={100}
								aria-label={`${racer.displayName} progress`}
							/>
							<div
								className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 transition-[left] duration-200 ease-out"
								style={{ left: `${percent}%` }}
							>
								<RacerAvatar
									racer={racer}
									className={cn(
										"h-6 w-6 ring-2 ring-background",
										me && "ring-primary/60",
										racer.ghost && "opacity-50 grayscale",
									)}
								/>
							</div>
							<Flag
								className={cn(
									"absolute -right-1 top-1/2 h-3.5 w-3.5 -translate-y-1/2",
									finished ? "text-primary" : "text-subtle",
								)}
								aria-hidden
							/>
						</div>
						<span className="text-right font-mono text-sm tabular-nums text-muted-foreground">
							{Math.round(wpm)}
							<span className="ml-0.5 text-[10px] text-subtle">wpm</span>
						</span>
					</li>
				);
			})}
		</ul>
	);
}

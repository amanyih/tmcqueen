import { Flag, WifiOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { gapToLeader, ordinal, type Standing } from "../lib/standings";
import { RacerAvatar } from "./racer-avatar";

function Tile({
	label,
	value,
	tone,
}: {
	label: string;
	value: React.ReactNode;
	tone?: "hot";
}) {
	return (
		<div
			className={cn(
				"rounded-2xl border bg-card px-4 py-3",
				tone === "hot" && "border-primary/40 bg-primary/[0.05]",
			)}
		>
			<dt className="text-[11px] uppercase tracking-wider text-subtle">
				{label}
			</dt>
			<dd className="mt-0.5 font-mono text-2xl tabular-nums">{value}</dd>
		</div>
	);
}

/** Live numbers while racing: place, speed, accuracy, gap, clock. */
export function RaceHud({
	rows,
	meId,
	accuracy,
	msLeft,
	started,
}: {
	rows: Standing[];
	meId?: string;
	accuracy: number | null;
	msLeft: number | null;
	started: boolean;
}) {
	const mine = rows.find((r) => r.racer.id === meId);
	const gap = gapToLeader(rows, meId);
	return (
		<dl
			className="grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-6"
			aria-live="off"
		>
			<Tile
				label="position"
				tone="hot"
				value={
					mine ? (
						<>
							{mine.finished
								? ordinal(mine.racer.place ?? mine.rank)
								: started
									? `P${mine.rank}`
									: "–"}
							<span className="text-sm text-muted-foreground">
								/{rows.length}
							</span>
						</>
					) : (
						"watching"
					)
				}
			/>
			<Tile
				label="speed"
				value={
					<>
						{Math.round(mine?.wpm ?? 0)}
						<span className="ml-1 text-sm text-muted-foreground">wpm</span>
					</>
				}
			/>
			<Tile
				label="accuracy"
				value={accuracy === null ? "–" : `${Math.round(accuracy)}%`}
			/>
			<Tile label="progress" value={`${Math.round(mine?.percent ?? 0)}%`} />
			<Tile
				label={gap?.leading ? "lead" : "to leader"}
				value={
					gap ? (
						<>
							{gap.chars}
							<span className="ml-1 text-sm text-muted-foreground">chars</span>
						</>
					) : (
						"–"
					)
				}
			/>
			<Tile
				label="time left"
				value={msLeft === null ? "–" : `${Math.ceil(msLeft / 1000)}s`}
			/>
		</dl>
	);
}

const placeTone = ["text-gold", "text-silver", "text-bronze"];

/** Right rail during a race: everyone, best first, with speed and progress. */
export function LiveStandings({
	rows,
	meId,
	started,
}: {
	rows: Standing[];
	meId?: string;
	started: boolean;
}) {
	return (
		<section aria-label="Standings" className="rounded-2xl border bg-card p-4">
			<h2 className="mb-3 text-xs uppercase tracking-wider text-subtle">
				Standings
			</h2>
			<ol className="space-y-2.5">
				{rows.map(({ racer, rank, percent, wpm, finished }) => {
					const me = racer.id === meId;
					return (
						<li
							key={racer.id}
							className={cn(
								"rounded-xl px-2 py-1.5",
								me && "bg-primary/[0.07]",
							)}
						>
							<div className="flex items-center gap-2.5">
								<span
									className={cn(
										"w-7 font-mono text-sm tabular-nums",
										finished
											? (placeTone[(racer.place ?? rank) - 1] ?? "")
											: "text-subtle",
									)}
								>
									{finished
										? ordinal(racer.place ?? rank)
										: started
											? `P${rank}`
											: "–"}
								</span>
								<RacerAvatar racer={racer} className="h-6 w-6" />
								<span
									className={cn(
										"min-w-0 flex-1 truncate text-sm",
										me && "font-medium",
									)}
								>
									{racer.displayName}
								</span>
								{!racer.connected && (
									<WifiOff
										className="h-3 w-3 text-subtle"
										aria-label="disconnected"
									/>
								)}
								{finished && (
									<Flag
										className="h-3.5 w-3.5 text-primary"
										aria-label="finished"
									/>
								)}
								<span className="font-mono text-xs tabular-nums text-muted-foreground">
									{Math.round(wpm)}
								</span>
							</div>
							<div className="ml-9 mt-1.5 h-1 overflow-hidden rounded-full bg-muted">
								<div
									className={cn(
										"h-full rounded-full transition-[width] duration-200",
										me ? "bg-primary" : "bg-foreground/40",
									)}
									style={{ width: `${percent}%` }}
								/>
							</div>
						</li>
					);
				})}
			</ol>
		</section>
	);
}

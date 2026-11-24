"use client";

import { Flag, WifiOff } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import {
	focusRows,
	gapToLeader,
	ordinal,
	type Standing,
} from "../lib/standings";
import { GhostTag } from "./ghost-tag";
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
	className,
}: {
	rows: Standing[];
	meId?: string;
	accuracy: number | null;
	msLeft: number | null;
	started: boolean;
	/** Grid override (e.g. two columns in a side rail). */
	className?: string;
}) {
	const mine = rows.find((r) => r.racer.id === meId);
	const gap = gapToLeader(rows, meId);
	return (
		<dl
			className={cn(
				"grid grid-cols-2 gap-3 sm:grid-cols-3 2xl:grid-cols-6",
				className,
			)}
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
	const [all, setAll] = useState(false);
	const big = rows.length > 10;
	const shown = big && !all ? focusRows(rows, meId) : rows;
	return (
		<section aria-label="Standings" className="rounded-2xl border bg-card p-4">
			<div className="mb-3 flex items-baseline justify-between">
				<h2 className="text-xs uppercase tracking-wider text-subtle">
					Standings
					{big && (
						<span className="ml-1.5 font-mono normal-case tracking-normal">
							{rows.length}
						</span>
					)}
				</h2>
				{big && (
					<button
						type="button"
						onClick={() => setAll((a) => !a)}
						className="text-xs text-muted-foreground hover:text-foreground"
					>
						{all ? "Show fewer" : `Show all ${rows.length}`}
					</button>
				)}
			</div>
			<ol
				className={cn(
					"space-y-2.5",
					all && big && "max-h-[28rem] overflow-y-auto pr-1",
				)}
			>
				{shown.map(({ racer, rank, percent, wpm, finished }, i) => {
					const me = racer.id === meId;
					const gap = i > 0 && shown[i - 1].rank < rank - 1;
					return (
						<li
							key={racer.id}
							data-gap={gap || undefined}
							className={cn(
								gap &&
									"relative mt-5 before:absolute before:-top-4 before:left-9 before:text-xs before:text-subtle before:content-['···']",
							)}
						>
							<div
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
									<RacerAvatar
										racer={racer}
										className={cn(
											"h-6 w-6",
											racer.ghost && "opacity-50 grayscale",
										)}
									/>
									<span
										className={cn(
											"min-w-0 flex-1 truncate text-sm",
											me && "font-medium",
										)}
									>
										{racer.displayName}
									</span>
									{racer.ghost && <GhostTag />}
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
							</div>
						</li>
					);
				})}
			</ol>
		</section>
	);
}

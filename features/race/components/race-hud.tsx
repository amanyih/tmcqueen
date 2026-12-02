"use client";

import { Flag, WifiOff } from "lucide-react";
import { type ReactNode, useState } from "react";
import { cn } from "@/lib/utils";
import {
	focusRows,
	gapToLeader,
	ordinal,
	type Standing,
} from "../lib/standings";
import { GhostTag } from "./ghost-tag";
import { RacerAvatar } from "./racer-avatar";

function Readout({ label, value }: { label: string; value: ReactNode }) {
	return (
		<div className="min-w-[3.5rem]">
			<dt className="text-[11px] uppercase tracking-wider text-subtle">
				{label}
			</dt>
			<dd className="font-mono text-xl tabular-nums leading-tight">{value}</dd>
		</div>
	);
}

/**
 * The strip under the race text, matching the one under a practice test:
 * time left, place, speed and accuracy, then your line to the flag.
 */
export function RaceStrip({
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
	const pct = Math.min(100, Math.max(0, mine?.percent ?? 0));
	return (
		<div className="flex flex-wrap items-center gap-x-8 gap-y-4 border-t px-6 py-4 md:px-10">
			<dl className="flex items-center gap-6" aria-live="off">
				<Readout
					label="time"
					value={msLeft === null ? "–" : `${Math.ceil(msLeft / 1000)}s`}
				/>
				<Readout
					label="place"
					value={
						mine && started ? (
							<>
								{mine.finished
									? ordinal(mine.racer.place ?? mine.rank)
									: `P${mine.rank}`}
								<span className="text-sm text-muted-foreground">
									/{rows.length}
								</span>
							</>
						) : (
							"–"
						)
					}
				/>
				<Readout
					label="wpm"
					value={started ? String(Math.round(mine?.wpm ?? 0)) : "–"}
				/>
				<Readout
					label="acc"
					value={accuracy === null ? "–" : `${Math.floor(accuracy)}%`}
				/>
			</dl>
			<div
				className="relative h-6 min-w-[8rem] flex-1"
				role="progressbar"
				aria-label="Your progress"
				aria-valuenow={Math.round(pct)}
				aria-valuemin={0}
				aria-valuemax={100}
			>
				<div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-[repeating-linear-gradient(90deg,hsl(var(--border))_0_6px,transparent_6px_10px)]" />
				<div
					className="absolute left-0 top-1/2 h-[2px] -translate-y-1/2 rounded-full bg-primary transition-[width] duration-200 ease-out"
					style={{ width: `${pct}%` }}
				/>
				<div
					className="absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-background bg-primary shadow-[0_0_0_3px_hsl(var(--primary)/0.18)] transition-[left] duration-200 ease-out"
					style={{ left: `${pct}%` }}
				/>
				<div className="absolute right-0 top-1/2 h-3 w-1.5 -translate-y-1/2 bg-[repeating-linear-gradient(180deg,hsl(var(--foreground))_0_3px,transparent_3px_6px)] opacity-50" />
			</div>
		</div>
	);
}

/** Your place and the gap to the racer ahead, for a side rail. */
export function RaceGap({
	rows,
	meId,
	started,
}: {
	rows: Standing[];
	meId?: string;
	started: boolean;
}) {
	const mine = rows.find((r) => r.racer.id === meId);
	const gap = gapToLeader(rows, meId);
	if (!mine) return null;
	return (
		<p className="text-sm text-muted-foreground">
			{!started
				? `${rows.length} racers on the grid.`
				: gap?.leading
					? `You lead by ${gap.chars} characters.`
					: gap
						? `${gap.chars} characters behind the leader.`
						: "Racing on your own."}
		</p>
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

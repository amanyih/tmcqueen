"use client";

import { Target, Trophy } from "lucide-react";
import Link from "next/link";
import { useId } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { type Lap, sessionWeakKeys } from "../hooks/use-session-laps";

function Card({
	title,
	children,
	className,
}: {
	title: string;
	children: React.ReactNode;
	className?: string;
}) {
	const id = useId();
	return (
		<section
			aria-labelledby={id}
			className={cn("rounded-2xl border bg-card p-5", className)}
		>
			<h2
				id={id}
				className="mb-4 text-xs font-medium uppercase tracking-wider text-subtle"
			>
				{title}
			</h2>
			{children}
		</section>
	);
}

/**
 * Under the test: this session's laps, your best for the current test and
 * the keys to work on.
 */
export function SessionPanel({
	laps,
	best,
	signedIn,
	showBest = true,
	testLabel,
	onDrill,
	layout = "row",
}: {
	laps: Lap[];
	/** Best WPM for the current test (null = none yet, undefined = unknown). */
	best?: number | null;
	signedIn: boolean;
	/** Drills, lessons and passages have no personal bests. */
	showBest?: boolean;
	testLabel: string;
	onDrill: (keys: string[]) => void;
	/** "rail": stacked in a side column on wide screens. */
	layout?: "row" | "rail";
}) {
	const recent = laps.slice(-10);
	const top = Math.max(1, ...recent.map((l) => l.wpm));
	const avg = laps.length
		? laps.reduce((s, l) => s + l.wpm, 0) / laps.length
		: 0;
	const avgAcc = laps.length
		? laps.reduce((s, l) => s + l.accuracy, 0) / laps.length
		: 0;
	const sessionBest = Math.max(0, ...laps.map((l) => l.wpm));
	const weak = sessionWeakKeys(laps);

	return (
		<div
			className={
				layout === "rail"
					? "grid gap-4"
					: showBest
						? "grid gap-4 md:grid-cols-[1.4fr_1fr_1fr] xl:grid-cols-1"
						: "grid gap-4 md:grid-cols-2 xl:grid-cols-1"
			}
		>
			<Card title="This session">
				{laps.length === 0 ? (
					<p className="text-sm text-muted-foreground">
						Every lap you finish lands here. The clock starts on your first key.
					</p>
				) : (
					<div className="flex items-end gap-4">
						<dl className="grid shrink-0 grid-cols-2 gap-x-5 gap-y-3">
							{[
								["laps", laps.length],
								["best", Math.round(sessionBest)],
								["avg wpm", Math.round(avg)],
								["avg acc", `${Math.floor(avgAcc)}%`],
							].map(([label, value]) => (
								<div key={label}>
									<dt className="text-[11px] uppercase tracking-wider text-subtle">
										{label}
									</dt>
									<dd className="font-mono text-xl tabular-nums">{value}</dd>
								</div>
							))}
						</dl>
						<ol
							className="flex h-20 min-w-0 flex-1 items-end justify-end gap-1 overflow-hidden"
							aria-label="WPM of each lap this session"
						>
							{recent.map((lap, i) => (
								<li
									key={lap.at}
									title={`${Math.round(lap.wpm)} wpm · ${lap.test}`}
									className={cn(
										"min-w-0 max-w-[14px] flex-1 rounded-t-sm",
										i === recent.length - 1 ? "bg-primary" : "bg-primary/30",
									)}
									style={{ height: `${Math.max(6, (lap.wpm / top) * 100)}%` }}
								/>
							))}
						</ol>
					</div>
				)}
			</Card>

			{showBest && (
				<Card title={`Best · ${testLabel}`}>
					{!signedIn ? (
						<p className="text-sm text-muted-foreground">
							<Link
								href="/login?callbackURL=/typing/practice"
								className="font-medium text-foreground hover:underline"
							>
								Sign in
							</Link>{" "}
							to track personal bests, badges and levels.
						</p>
					) : best === undefined ? (
						<div className="h-12 animate-pulse rounded-lg bg-muted" />
					) : best === null ? (
						<p className="text-sm text-muted-foreground">
							No result for this test yet — your next lap sets the mark.
						</p>
					) : (
						<div className="flex items-center gap-4">
							<Trophy className="h-7 w-7 text-gold" />
							<div>
								<p className="font-mono text-3xl tabular-nums">
									{Math.round(best)}
									<span className="ml-1 text-sm text-muted-foreground">
										wpm
									</span>
								</p>
								<p className="text-xs text-muted-foreground">
									{sessionBest > 0
										? sessionBest >= best
											? "Matched or beaten this session"
											: `${Math.round(best - sessionBest)} wpm to go this session`
										: "Beat it on your next lap"}
								</p>
							</div>
						</div>
					)}
				</Card>
			)}

			<Card title="Keys to watch">
				{weak.length === 0 ? (
					<p className="text-sm text-muted-foreground">
						Keys you miss across laps show up here.
					</p>
				) : (
					<div className="space-y-3">
						<ul className="flex flex-wrap gap-1.5">
							{weak.map((k) => (
								<li
									key={k.key}
									className="flex items-center gap-1.5 rounded-md border px-2 py-1"
									title={`${k.misses} of ${k.attempts} missed`}
								>
									<kbd className="font-mono text-sm">{k.key}</kbd>
									<span className="font-mono text-[11px] text-error">
										{Math.round(k.rate * 100)}%
									</span>
								</li>
							))}
						</ul>
						<Button
							size="sm"
							variant="outline"
							className="gap-1.5"
							onClick={() => onDrill(weak.map((k) => k.key))}
						>
							<Target className="h-3.5 w-3.5" /> Drill these
						</Button>
					</div>
				)}
			</Card>
		</div>
	);
}

"use client";

import {
	ArrowRight,
	Check,
	CloudOff,
	Copy,
	Loader2,
	RotateCcw,
	Share2,
	Target,
	TrendingDown,
	TrendingUp,
	Trophy,
} from "lucide-react";
import Link from "next/link";
import { type ReactNode, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { ShareDialog } from "@/features/share/share-dialog";
import { cn } from "@/lib/utils";
import type { PracticeMetrics } from "../../engine/metrics";
import { DailyResultActions } from "../daily-coach";
import { FingerBars, MixUps, Rhythm, SlowestPairs } from "./deep-insights";
import { AccuracyRing, SpeedGauge } from "./gauges";
import { KeyHeatmap } from "./key-heatmap";
import { SpeedChart } from "./speed-chart";

export type SaveState = "saving" | "saved" | "failed" | "rejected" | "guest";

/** The kind label a daily challenge run carries (see the practice page). */
export const DAILY_LABEL = "Daily challenge";

export type TestLabel = {
	mode: "time" | "words";
	subMode: number;
	language: string;
	punctuation: boolean;
	numbers: boolean;
	/** Practice kind label, e.g. "Lesson" or "Home row drill" (non-ranked). */
	kind?: string;
};

type Props = {
	metrics: PracticeMetrics;
	test: TestLabel;
	save: Promise<SaveState> | SaveState;
	/** Best WPM for this test before this attempt; null = none yet, undefined = unknown. */
	previousBest?: number | null;
	onNext?: () => void;
	onRetry?: () => void;
	onDrill?: (keys: string[]) => void;
	/** Saves (if needed) and shares the result; returns its link and card. */
	onShare?: () => Promise<{ url: string; image: string }>;
	/**
	 * A saved result opened from history: no actions, and only what results
	 * store (no mix-ups or per-word speeds).
	 */
	saved?: { date: string };
};

/** 45 → "45s", 300 → "5 min", 150 → "2:30". */
export function clock(seconds: number) {
	if (seconds < 60) return `${seconds}s`;
	if (seconds % 60 === 0 && seconds >= 300) return `${seconds / 60} min`;
	return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function describeTest(test: TestLabel) {
	return [
		test.kind,
		test.mode === "time" ? clock(test.subMode) : `${test.subMode} words`,
		test.language,
		test.punctuation && "punctuation",
		test.numbers && "numbers",
	]
		.filter(Boolean)
		.join(" · ");
}

function useSaveState(save: Props["save"]) {
	const [state, setState] = useState<SaveState>(
		typeof save === "string" ? save : "saving",
	);
	useEffect(() => {
		if (typeof save === "string") {
			setState(save);
			return;
		}
		let active = true;
		setState("saving");
		save.then((s) => active && setState(s));
		return () => {
			active = false;
		};
	}, [save]);
	return state;
}

function BestChip({
	wpm,
	previous,
}: {
	wpm: number;
	previous?: number | null;
}) {
	if (previous === undefined) return null;
	const delta = Math.round(wpm) - Math.round(previous ?? 0);
	if (previous === null || delta > 0) {
		return (
			<span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
				<Trophy className="h-3.5 w-3.5" />
				{previous === null ? "First result for this test" : "New personal best"}
				{previous !== null && <span className="font-mono">+{delta}</span>}
			</span>
		);
	}
	return (
		<span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">
			{delta === 0 ? (
				<TrendingUp className="h-3.5 w-3.5" />
			) : (
				<TrendingDown className="h-3.5 w-3.5" />
			)}
			{delta === 0 ? "Matches your best" : `${-delta} below your best`}
			<span className="font-mono">({Math.round(previous)})</span>
		</span>
	);
}

function SaveLine({ state }: { state: SaveState }) {
	if (state === "guest") {
		return (
			<p className="flex flex-wrap items-center justify-center gap-x-1.5 text-sm text-muted-foreground">
				<CloudOff className="h-4 w-4" />
				<Link
					href="/login?callbackURL=/typing/practice"
					className="font-medium text-foreground underline-offset-4 hover:underline"
				>
					Log in
				</Link>
				or
				<Link
					href="/signup?callbackURL=/typing/practice"
					className="font-medium text-foreground underline-offset-4 hover:underline"
				>
					sign up
				</Link>
				to save this result — we&apos;ll keep it until you do.
			</p>
		);
	}
	const content = {
		saving: [<Loader2 key="i" className="h-4 w-4 animate-spin" />, "Saving…"],
		saved: [
			<Check key="i" className="h-4 w-4 text-success" />,
			"Saved to your profile.",
		],
		failed: [
			<CloudOff key="i" className="h-4 w-4 text-destructive" />,
			"Could not save this result.",
		],
		rejected: [
			<CloudOff key="i" className="h-4 w-4 text-destructive" />,
			"Not saved: this result's numbers didn't add up.",
		],
	}[state];
	return (
		<p className="flex items-center justify-center gap-1.5 text-sm text-muted-foreground">
			{content[0]}
			{content[1]}
		</p>
	);
}

function Tile({
	label,
	value,
	hint,
}: {
	label: string;
	value: ReactNode;
	hint?: string;
}) {
	// The dt/dd pair stays a direct child of the dl's div, tooltip or not.
	const body = (
		<div
			className={cn("rounded-xl bg-surface px-3.5 py-3", hint && "cursor-help")}
		>
			<dt className="text-[11px] uppercase tracking-wider text-subtle">
				{label}
			</dt>
			<dd className="mt-1 font-mono text-xl tabular-nums">{value}</dd>
		</div>
	);
	if (!hint) return body;
	return (
		<Tooltip>
			<TooltipTrigger asChild>{body}</TooltipTrigger>
			<TooltipContent>{hint}</TooltipContent>
		</Tooltip>
	);
}

/** Correct / mistakes left / mistakes fixed as one proportional bar. */
function CharacterBar({ chars }: { chars: PracticeMetrics["chars"] }) {
	const total = chars.correct + chars.incorrect + chars.corrected || 1;
	const parts = [
		{ label: "correct", value: chars.correct, className: "bg-foreground/80" },
		{ label: "left wrong", value: chars.incorrect, className: "bg-error" },
		{ label: "fixed", value: chars.corrected, className: "bg-gold" },
	];
	return (
		<div className="space-y-2">
			<h3 className="text-xs uppercase tracking-wider text-subtle">
				characters
			</h3>
			<div className="flex h-2 gap-0.5 overflow-hidden rounded-full">
				{parts.map(
					(p) =>
						p.value > 0 && (
							<span
								key={p.label}
								className={p.className}
								style={{ width: `${(p.value / total) * 100}%` }}
							/>
						),
				)}
			</div>
			<ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
				{parts.map((p) => (
					<li key={p.label} className="flex items-center gap-1.5">
						<span className={cn("h-2 w-2 rounded-full", p.className)} />
						{p.label}
						<span className="font-mono text-foreground">{p.value}</span>
					</li>
				))}
			</ul>
		</div>
	);
}

/** The finished-test screen: a lap report shown in place of the text. */
export function PracticeResults({
	metrics,
	test,
	save,
	previousBest,
	onNext,
	onRetry,
	onDrill,
	onShare,
	saved,
}: Props) {
	const saveState = useSaveState(save);
	const weakKeys = metrics.worstKeys.map((k) => k.key);

	const [sharing, setSharing] = useState(false);

	const copy = () => {
		const summary = `${Math.round(metrics.wpm)} wpm · ${Math.round(metrics.accuracy)}% accuracy · ${describeTest(test)} — Keys`;
		navigator.clipboard
			.writeText(summary)
			.then(() => toast.success("Result copied"))
			.catch(() => toast.error("Couldn't copy"));
	};

	return (
		<TooltipProvider delayDuration={150}>
			<section aria-label="Test results" className="space-y-4 animate-fade-up">
				{/* Screen readers hear the outcome without hunting for it. */}
				<output className="sr-only">
					Test finished: {Math.round(metrics.wpm)} words per minute,{" "}
					{Math.round(metrics.accuracy)}% accuracy
					{metrics.worstKeys.length
						? `. Most missed keys: ${metrics.worstKeys
								.slice(0, 3)
								.map((k) => k.key)
								.join(", ")}`
						: ""}
					.
				</output>
				<div className="overflow-hidden rounded-2xl border bg-card">
					<header className="flex flex-wrap items-center justify-between gap-3 border-b px-6 py-4">
						<div className="flex items-center gap-3">
							<span className="flex h-6 items-center gap-1" aria-hidden>
								<span className="h-full w-1 -skew-x-12 rounded-sm bg-primary" />
								<span className="h-full w-1 -skew-x-12 rounded-sm bg-primary/50" />
							</span>
							<div>
								<p className="text-sm font-semibold">
									{saved ? `Lap report · ${saved.date}` : "Lap report"}
								</p>
								<p className="text-xs text-muted-foreground">
									{describeTest(test)}
								</p>
							</div>
						</div>
						<BestChip wpm={metrics.wpm} previous={previousBest} />
					</header>

					{/* Three columns on wide screens so the report fits one screen. */}
					<div className="grid gap-x-8 gap-y-8 p-6 md:grid-cols-2 xl:grid-cols-[20rem_minmax(0,1fr)_19rem]">
						<div className="space-y-5">
							<div className="flex items-center justify-center gap-2 xl:justify-between">
								<SpeedGauge wpm={metrics.wpm} best={previousBest} />
								<AccuracyRing
									value={metrics.accuracy}
									label={formatPercent(metrics.accuracy)}
								/>
							</div>
							<dl className="grid grid-cols-2 gap-2">
								<Tile
									label="raw"
									value={Math.round(metrics.rawWpm)}
									hint="Every keystroke per minute, including ones you corrected"
								/>
								<Tile
									label="consistency"
									value={`${Math.round(metrics.consistency)}%`}
									hint="How steady your speed was from second to second"
								/>
								<Tile
									label="burst"
									value={Math.round(metrics.burst)}
									hint="Your fastest single word"
								/>
								<Tile
									label="time"
									value={`${Math.round(metrics.durationMs / 1000)}s`}
								/>
							</dl>
							<CharacterBar chars={metrics.chars} />
							<Rhythm metrics={metrics} />
						</div>

						<div className="min-w-0 space-y-6">
							<SpeedChart series={metrics.series} />
							<div className="grid gap-6 sm:grid-cols-2">
								<SlowestPairs metrics={metrics} />
								<FingerBars metrics={metrics} />
							</div>
						</div>

						<div className="space-y-6 md:col-span-2 xl:col-span-1">
							<KeyHeatmap keys={metrics.keys} worst={metrics.worstKeys} />
							<div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-1">
								{!saved && <MixUps metrics={metrics} />}
								<div className={cn("space-y-6", saved && "hidden")}>
									<div className="space-y-2">
										<h3 className="text-xs uppercase tracking-wider text-subtle">
											slowest words
										</h3>
										{metrics.slowestWords.length ? (
											<ul className="space-y-1">
												{metrics.slowestWords.map((w) => (
													<li
														key={w.word}
														className="flex items-center justify-between gap-4 text-sm"
													>
														<span>{w.word}</span>
														<span className="font-mono text-xs text-muted-foreground">
															{Math.round(w.wpm)} wpm
														</span>
													</li>
												))}
											</ul>
										) : (
											<p className="text-sm text-muted-foreground">—</p>
										)}
									</div>
								</div>
							</div>
						</div>
					</div>

					{!saved && onNext && onRetry && onDrill && (
						<footer className="flex flex-wrap items-center justify-between gap-3 border-t bg-surface px-6 py-4">
							{test.kind === DAILY_LABEL ? (
								<DailyResultActions language={test.language} />
							) : (
								<div className="flex flex-wrap items-center gap-2">
									<Button onClick={onNext} className="gap-2">
										Next lap <ArrowRight className="h-4 w-4" />
									</Button>
									<Button variant="outline" onClick={onRetry} className="gap-2">
										<RotateCcw className="h-4 w-4" /> Retry same text
									</Button>
									{weakKeys.length > 0 && (
										<Button
											variant="outline"
											onClick={() => onDrill(weakKeys)}
											className="gap-2"
										>
											<Target className="h-4 w-4" /> Drill weak keys
										</Button>
									)}
								</div>
							)}
							<div className="flex items-center gap-3">
								{test.kind !== DAILY_LABEL && (
									<span className="hidden text-xs text-subtle sm:inline">
										<kbd className="rounded border px-1 font-mono">enter</kbd>{" "}
										next lap
									</span>
								)}
								<Button
									variant="ghost"
									size="icon"
									onClick={copy}
									aria-label="Copy result"
								>
									<Copy className="h-4 w-4" />
								</Button>
								{onShare && (
									<>
										<Button
											variant="outline"
											size="sm"
											onClick={() => setSharing(true)}
											className="border-primary/40 bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground"
										>
											<Share2 className="mr-2 h-4 w-4" /> Share
										</Button>
										<ShareDialog
											open={sharing}
											onOpenChange={setSharing}
											{...(test.kind === DAILY_LABEL
												? {
														title: "Share your daily",
														description:
															"A link to your daily result; its preview shows the day, your speed, place and streak.",
														text: `Keys Daily Challenge: ${Math.round(metrics.wpm)} wpm. Same words for everyone today. Your turn:`,
														target: "daily" as const,
														fileName: `keys-daily-${Math.round(metrics.wpm)}wpm.png`,
													}
												: {
														title: "Share your result",
														description:
															"A link to this lap report; its preview is your card, with a QR code to the same test.",
														text: `I typed ${Math.round(metrics.wpm)} wpm on Keys. Can you beat it?`,
														target: "test" as const,
														fileName: `keys-${Math.round(metrics.wpm)}wpm.png`,
													})}
											prepare={onShare}
										/>
									</>
								)}
							</div>
						</footer>
					)}
				</div>
				{!saved && <SaveLine state={saveState} />}
			</section>
		</TooltipProvider>
	);
}

/** Never rounds a near-miss up to a perfect 100%. */
export function formatPercent(value: number) {
	const rounded = Math.round(value);
	return `${rounded === 100 && value < 100 ? 99 : rounded}%`;
}

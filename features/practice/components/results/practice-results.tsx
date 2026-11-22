"use client";

import {
	ArrowRight,
	Check,
	CloudOff,
	Copy,
	Loader2,
	RotateCcw,
	Target,
	TrendingDown,
	TrendingUp,
	Trophy,
} from "lucide-react";
import Link from "next/link";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	Tooltip,
	TooltipContent,
	TooltipProvider,
	TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { PracticeMetrics } from "../../engine/metrics";
import { SpeedChart } from "./speed-chart";

export type SaveState = "saving" | "saved" | "failed" | "guest";

export type TestLabel = {
	mode: "time" | "words";
	subMode: number;
	language: string;
	punctuation: boolean;
	numbers: boolean;
};

type Props = {
	metrics: PracticeMetrics;
	test: TestLabel;
	save: Promise<SaveState> | SaveState;
	/** Best WPM for this test before this attempt; null = none yet, undefined = unknown. */
	previousBest?: number | null;
	onNext: () => void;
	onRetry: () => void;
	onDrill: (keys: string[]) => void;
};

export function describeTest(test: TestLabel) {
	return [
		test.mode === "time" ? `${test.subMode}s` : `${test.subMode} words`,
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

function Stat({
	label,
	value,
	hint,
	className,
}: {
	label: string;
	value: ReactNode;
	hint?: string;
	className?: string;
}) {
	const body = (
		<div className={cn("min-w-0", className)}>
			<dt className="text-xs text-muted-foreground">{label}</dt>
			<dd className="mt-0.5 font-mono text-xl tabular-nums text-foreground">
				{value}
			</dd>
		</div>
	);
	if (!hint) return body;
	return (
		<Tooltip>
			<TooltipTrigger asChild>
				<div className="cursor-help">{body}</div>
			</TooltipTrigger>
			<TooltipContent>{hint}</TooltipContent>
		</Tooltip>
	);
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
	}[state];
	return (
		<p className="flex items-center justify-center gap-1.5 text-sm text-muted-foreground">
			{content[0]}
			{content[1]}
		</p>
	);
}

/** The finished-test screen: shown in place of the text, not in a dialog. */
export function PracticeResults({
	metrics,
	test,
	save,
	previousBest,
	onNext,
	onRetry,
	onDrill,
}: Props) {
	const saveState = useSaveState(save);
	const nextRef = useRef<HTMLButtonElement>(null);
	const weakKeys = metrics.worstKeys.map((k) => k.key);

	useEffect(() => {
		nextRef.current?.focus({ preventScroll: true });
	}, []);

	const copy = () => {
		const summary = `${Math.round(metrics.wpm)} wpm · ${Math.round(metrics.accuracy)}% accuracy · ${describeTest(test)} — Typing McQueen`;
		navigator.clipboard
			.writeText(summary)
			.then(() => toast.success("Result copied"))
			.catch(() => toast.error("Couldn't copy"));
	};

	return (
		<TooltipProvider delayDuration={150}>
			<section
				aria-label="Test results"
				className="w-full space-y-8 animate-fade-up"
			>
				<div className="grid gap-8 md:grid-cols-[13rem_1fr] md:items-end">
					<div className="space-y-4">
						<div>
							<p className="text-sm text-muted-foreground">wpm</p>
							<p
								className="font-mono text-7xl font-medium leading-none tracking-tight text-primary tabular-nums"
								data-testid="result-wpm"
							>
								{Math.round(metrics.wpm)}
							</p>
						</div>
						<div>
							<p className="text-sm text-muted-foreground">accuracy</p>
							<p className="font-mono text-4xl leading-none tracking-tight tabular-nums">
								{formatPercent(metrics.accuracy)}
							</p>
						</div>
						<BestChip wpm={metrics.wpm} previous={previousBest} />
					</div>
					<SpeedChart series={metrics.series} />
				</div>

				<dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-y py-5 sm:grid-cols-3 lg:grid-cols-6">
					<Stat
						label="raw"
						value={Math.round(metrics.rawWpm)}
						hint="Every keystroke per minute, including ones you corrected"
					/>
					<Stat
						label="consistency"
						value={`${Math.round(metrics.consistency)}%`}
						hint="How steady your speed was from second to second"
					/>
					<Stat
						label="burst"
						value={Math.round(metrics.burst)}
						hint="Your fastest single word"
					/>
					<Stat
						label="characters"
						value={
							<span>
								<span className="text-foreground">{metrics.chars.correct}</span>
								<span className="text-subtle">/</span>
								<span className="text-error">{metrics.chars.incorrect}</span>
								<span className="text-subtle">/</span>
								<span className="text-muted-foreground">
									{metrics.chars.corrected}
								</span>
							</span>
						}
						hint="correct / mistakes left / mistakes fixed"
					/>
					<Stat
						label="time"
						value={`${Math.round(metrics.durationMs / 1000)}s`}
					/>
					<Stat
						label="test"
						value={
							<span className="block truncate font-sans text-sm leading-7">
								{describeTest(test)}
							</span>
						}
					/>
				</dl>

				<div className="grid gap-6 sm:grid-cols-2">
					<div>
						<h3 className="text-xs text-muted-foreground">weak keys</h3>
						{metrics.worstKeys.length ? (
							<ul className="mt-2 flex flex-wrap gap-2">
								{metrics.worstKeys.map((k) => (
									<li
										key={k.key}
										className="flex items-center gap-2 rounded-md border px-2 py-1"
										title={`${k.misses} of ${k.attempts} wrong${k.typedAs ? ` · often typed “${k.typedAs}”` : ""}`}
									>
										<kbd className="font-mono text-base text-foreground">
											{k.key}
										</kbd>
										<span className="font-mono text-xs text-error">
											{Math.round(k.rate * 100)}%
										</span>
									</li>
								))}
							</ul>
						) : (
							<p className="mt-2 text-sm text-muted-foreground">
								No mistakes. Clean run.
							</p>
						)}
					</div>
					<div>
						<h3 className="text-xs text-muted-foreground">slowest words</h3>
						{metrics.slowestWords.length ? (
							<ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
								{metrics.slowestWords.map((w) => (
									<li key={w.word} className="font-mono text-sm">
										{w.word}{" "}
										<span className="text-xs text-muted-foreground">
											{Math.round(w.wpm)} wpm
										</span>
									</li>
								))}
							</ul>
						) : (
							<p className="mt-2 text-sm text-muted-foreground">—</p>
						)}
					</div>
				</div>

				<div className="flex flex-col items-center gap-4">
					<div className="flex flex-wrap items-center justify-center gap-2">
						<Button ref={nextRef} onClick={onNext} className="gap-2">
							Next test <ArrowRight className="h-4 w-4" />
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
								<Target className="h-4 w-4" /> Practice weak keys
							</Button>
						)}
						<Button
							variant="ghost"
							size="icon"
							onClick={copy}
							aria-label="Copy result"
						>
							<Copy className="h-4 w-4" />
						</Button>
					</div>
					<p className="text-xs text-subtle">
						<kbd className="rounded border px-1 font-mono">enter</kbd> next ·{" "}
						<kbd className="rounded border px-1 font-mono">esc</kbd> next
					</p>
					<SaveLine state={saveState} />
				</div>
			</section>
		</TooltipProvider>
	);
}

/** Never rounds a near-miss up to a perfect 100%. */
export function formatPercent(value: number) {
	const rounded = Math.round(value);
	return `${rounded === 100 && value < 100 ? 99 : rounded}%`;
}

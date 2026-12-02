"use client";

import { CircleHelp, Keyboard, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { WordType } from "@/types";
import { netCharacters } from "../engine/metrics";
import type { Keystroke } from "../engine/typing-engine";

/** Re-renders every `ms` while active, for live readouts. */
function useNow(active: boolean, ms = 250) {
	const [now, setNow] = useState(() => Date.now());
	useEffect(() => {
		if (!active) return;
		const id = setInterval(() => setNow(Date.now()), ms);
		return () => clearInterval(id);
	}, [active, ms]);
	return now;
}

const SHORTCUTS: [string[], string][] = [
	[["Backspace"], "Delete a letter"],
	[["Ctrl", "⌫"], "Delete a word"],
	[["⌥ / ⌘", "⌫"], "Delete a word (Mac)"],
	[["Esc"], "Restart"],
	[["Tab", "Enter"], "Restart"],
	[["Enter"], "Next lap (on results)"],
	[["Ctrl / ⌘", "K"], "Show or hide the keyboard"],
];

function Readout({ label, value }: { label: string; value: string }) {
	return (
		<div className="min-w-[3.5rem]">
			<p className="text-[11px] uppercase tracking-wider text-subtle">
				{label}
			</p>
			<p className="font-mono text-xl tabular-nums leading-tight">{value}</p>
		</div>
	);
}

/**
 * The strip under the text: what's left, live speed and accuracy, and the
 * lap line with your marker moving toward the flag.
 */
export function LapHud({
	leftLabel,
	leftValue,
	progress,
	startedAt,
	words,
	keystrokes,
	onRestart,
	liveStats = true,
	guide,
}: {
	leftLabel: string;
	leftValue: string;
	progress: number;
	startedAt: number | null;
	/** The text so far: live wpm is counted exactly like the result's. */
	words: WordType[];
	keystrokes: Keystroke[];
	onRestart: () => void;
	liveStats?: boolean;
	/** The keyboard guide toggle. */
	guide?: { on: boolean; toggle: () => void };
}) {
	const now = useNow(startedAt !== null);
	const elapsed = startedAt === null ? 0 : Math.max(now - startedAt, 1);
	const correct = keystrokes.filter((k) => k.correct).length;
	// Same definitions as the result screen, so the numbers don't jump at the end.
	const wpm =
		elapsed > 1500
			? Math.round(netCharacters(words) / 5 / (elapsed / 60_000))
			: 0;
	const accuracy = keystrokes.length
		? Math.round((correct / keystrokes.length) * 100)
		: 100;
	const pct = Math.min(100, Math.max(0, progress));

	return (
		<div className="flex flex-wrap items-center gap-x-8 gap-y-4 border-t px-6 py-4 md:px-10">
			<div className="flex items-center gap-6">
				<Readout label={leftLabel} value={leftValue} />
				{liveStats && (
					<>
						<Readout label="wpm" value={startedAt ? String(wpm) : "–"} />
						<Readout label="acc" value={startedAt ? `${accuracy}%` : "–"} />
					</>
				)}
			</div>
			<div
				className="relative h-6 min-w-[8rem] flex-1"
				role="progressbar"
				aria-label="Test progress"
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
			<Popover>
				<PopoverTrigger asChild>
					<Button variant="ghost" size="icon" aria-label="Keyboard shortcuts">
						<CircleHelp className="h-4 w-4" />
					</Button>
				</PopoverTrigger>
				<PopoverContent align="end" className="w-72 text-sm">
					<p className="mb-2 font-medium">Shortcuts</p>
					<dl className="space-y-1.5">
						{SHORTCUTS.map(([keys, what]) => (
							<div
								key={what}
								className="flex items-center justify-between gap-3"
							>
								<dt className="text-muted-foreground">{what}</dt>
								<dd className="flex gap-1">
									{keys.map((k) => (
										<kbd
											key={k}
											className="rounded border bg-muted px-1.5 font-mono text-[11px]"
										>
											{k}
										</kbd>
									))}
								</dd>
							</div>
						))}
					</dl>
				</PopoverContent>
			</Popover>
			{guide && (
				<Button
					variant="ghost"
					size="icon"
					onClick={guide.toggle}
					aria-pressed={guide.on}
					aria-label={guide.on ? "Hide keyboard" : "Show keyboard"}
					title={`${guide.on ? "Hide" : "Show"} keyboard (Ctrl/⌘ K)`}
					className={cn("hidden md:inline-flex", guide.on && "text-primary")}
				>
					<Keyboard className="h-4 w-4" />
				</Button>
			)}
			<Button
				variant="ghost"
				size="icon"
				onClick={onRestart}
				aria-label="Restart test"
				title="Restart (Esc)"
			>
				<RotateCcw className="h-4 w-4" />
			</Button>
		</div>
	);
}

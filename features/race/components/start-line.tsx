"use client";

import { Ghost, Loader2, Plus, UserPlus, Zap } from "lucide-react";
import type { CSSProperties } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { RacePulse } from "../types";
import { RacerAvatar } from "./racer-avatar";

type Props = {
	quick: () => void;
	create: (template?: string, options?: { invite?: boolean }) => void;
	creating: string | null;
	pulse?: RacePulse;
};

type Lane = { name: string; avatar: string; wpm: number; you?: boolean };

/** Stand-ins until the latest winners load, or when few have raced. */
const FALLBACK: Lane[] = [
	{ name: "Ghost", avatar: "", wpm: 92 },
	{ name: "Ghost", avatar: "", wpm: 74 },
	{ name: "Ghost", avatar: "", wpm: 61 },
];

/**
 * The top of the races page: one big way in (a quick race that starts by
 * itself), the two ways to race friends, and a small track showing what a
 * quick race is: you against ghosts of real runs.
 */
export function StartLine({ quick, create, creating, pulse }: Props) {
	// Latest winners, one lane each, topped up with stand-ins; fastest first.
	const seen = new Set<string>();
	const winners: Lane[] = [];
	for (const w of pulse?.recent ?? []) {
		if (!w.winner || seen.has(w.winner.id)) continue;
		seen.add(w.winner.id);
		winners.push({
			name: w.winner.displayName,
			avatar: w.winner.avatar,
			wpm: Math.round(w.wpm),
		});
	}
	const field = [...winners, ...FALLBACK]
		.slice(0, 3)
		.sort((x, y) => y.wpm - x.wpm);
	const lanes: Lane[] = [
		field[0],
		{ name: "You", avatar: "", wpm: 0, you: true },
		...field.slice(1),
	];
	const online = pulse?.racersOnline ?? 0;
	return (
		<section
			aria-label="Start a race"
			className="relative overflow-hidden rounded-2xl border bg-card"
		>
			<div
				aria-hidden
				className="pointer-events-none absolute inset-0 bg-[radial-gradient(60rem_20rem_at_0%_0%,hsl(var(--primary)/0.08),transparent_60%)]"
			/>
			<div className="relative grid gap-6 p-5 sm:p-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] md:items-center md:gap-x-8 md:gap-y-5">
				<div>
					<p className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-primary">
						<span className="relative flex h-2 w-2">
							<span className="absolute inline-flex h-full w-full rounded-full bg-primary opacity-75 motion-safe:animate-ping" />
							<span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
						</span>
						{online > 0
							? `${online} ${online === 1 ? "racer" : "racers"} online`
							: "Always a race ready"}
					</p>
					<h2 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
						On the grid in seconds
					</h2>
					<p className="mt-2 max-w-md text-sm text-muted-foreground">
						A quick race puts you in the fullest open grid and starts by itself.
						Nobody around? Ghosts of real typists&apos; runs fill the empty
						seats, clearly marked.
					</p>
				</div>

				<DemoTrack lanes={lanes} />

				<div className="flex flex-wrap items-center gap-2 md:col-span-2">
					<Button
						size="lg"
						className="h-12 w-full px-6 text-base sm:w-auto"
						disabled={!!creating}
						data-tour="quick-race"
						onClick={quick}
					>
						{creating === "quick" ? (
							<Loader2 className="mr-2 h-4 w-4 animate-spin" />
						) : (
							<Zap className="mr-2 h-4 w-4" />
						)}
						Quick race
					</Button>
					<Button
						size="lg"
						variant="outline"
						className="h-12 flex-1 sm:flex-none"
						disabled={!!creating}
						data-tour="create-race"
						onClick={() => create()}
					>
						{creating === "classic" ? (
							<Loader2 className="mr-2 h-4 w-4 animate-spin" />
						) : (
							<Plus className="mr-2 h-4 w-4" />
						)}
						Create a race
					</Button>
					<Button
						size="lg"
						variant="ghost"
						className="h-12 flex-1 sm:flex-none"
						disabled={!!creating}
						onClick={() => create("classic", { invite: true })}
					>
						{creating === "invite" ? (
							<Loader2 className="mr-2 h-4 w-4 animate-spin" />
						) : (
							<UserPlus className="mr-2 h-4 w-4" />
						)}
						Invite friends
					</Button>
					<p className="text-xs text-subtle sm:ml-2">
						No account needed. Lobbies start once two or more are in.
					</p>
				</div>
			</div>
		</section>
	);
}

/**
 * Decorative: four lanes looping a finish. The fastest ghost reaches the
 * flag, you're close behind, the rest trail by their speed.
 */
function DemoTrack({ lanes }: { lanes: Lane[] }) {
	const top = Math.max(...lanes.filter((l) => !l.you).map((l) => l.wpm), 1);
	const reach = (l: Lane) =>
		l.you ? 94 : Math.max(38, Math.round((l.wpm / top) * 100));
	return (
		<div
			aria-hidden
			className="rounded-xl border bg-background/70 p-3 sm:p-4"
			data-testid="demo-track"
		>
			<div className="mb-2 flex items-center justify-between text-[10px] uppercase tracking-wider text-subtle">
				<span>Quick race · 30 words</span>
				<span className="font-mono">finish</span>
			</div>
			<ul className="space-y-1.5">
				{lanes.map((lane, i) => {
					const to = reach(lane);
					return (
						<li
							// biome-ignore lint/suspicious/noArrayIndexKey: fixed decorative lanes
							key={i}
							className={cn(
								"grid grid-cols-[minmax(0,6.5rem)_1fr_2.75rem] items-center gap-3 rounded-lg px-2 py-1.5",
								lane.you && "bg-primary/[0.07]",
							)}
							style={
								{
									"--to": `${to}%`,
									"--delay": `${i * 90}ms`,
								} as CSSProperties
							}
						>
							<span
								className={cn(
									"flex min-w-0 items-center gap-1 truncate text-xs",
									lane.you
										? "font-medium text-foreground"
										: "text-muted-foreground",
								)}
							>
								{!lane.you && (
									<Ghost className="h-3 w-3 shrink-0 text-subtle" />
								)}
								<span className="truncate">{lane.name}</span>
							</span>
							<div className="relative h-6">
								<div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-border" />
								<div
									className={cn(
										"demo-fill absolute left-0 top-1/2 -translate-y-1/2 rounded-full",
										lane.you
											? "h-[3px] bg-gradient-to-r from-primary/0 via-primary/60 to-primary"
											: "h-[2px] bg-gradient-to-r from-foreground/0 to-foreground/40",
									)}
								/>
								<div className="demo-car absolute top-1/2 -translate-x-1/2 -translate-y-1/2">
									{lane.you ? (
										<span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[9px] font-semibold text-primary-foreground ring-2 ring-background">
											You
										</span>
									) : (
										<RacerAvatar
											racer={{ displayName: lane.name, avatar: lane.avatar }}
											className="h-5 w-5 opacity-60 ring-2 ring-background grayscale"
										/>
									)}
								</div>
							</div>
							<span className="text-right font-mono text-xs tabular-nums text-muted-foreground">
								{lane.you ? "?" : lane.wpm}
								<span className="ml-0.5 text-[9px] text-subtle">wpm</span>
							</span>
						</li>
					);
				})}
			</ul>
		</div>
	);
}

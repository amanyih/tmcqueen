"use client";

import {
	Flag,
	MessageSquare,
	Minimize2,
	Volume2,
	VolumeX,
	X,
} from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { SpeedGauge } from "@/features/practice/components/results/gauges";
import { cn } from "@/lib/utils";
import { gapToLeader, ordinal, type Standing } from "../lib/standings";
import { WIN_RULES } from "../rules";
import type { RaceState } from "../types";
import { RacePack } from "./race-pack";
import { RacerAvatar } from "./racer-avatar";

/** Big lanes: each car (avatar) leaves a trail toward the checkered flag. */
function CockpitTrack({
	lanes,
	meId,
	started,
	compact,
}: {
	lanes: Standing[];
	meId?: string;
	started: boolean;
	/** Thinner lanes for big races. */
	compact?: boolean;
}) {
	return (
		<ul className={compact ? "space-y-1" : "space-y-2"} aria-label="Race track">
			{lanes.map(({ racer, percent, wpm, rank, finished }) => {
				const me = racer.id === meId;
				return (
					<li
						key={racer.id}
						data-testid={`lane-${racer.displayName}`}
						className={cn(
							"grid grid-cols-[2.5rem_minmax(0,1fr)_3.5rem] items-center gap-x-3 gap-y-1 rounded-xl px-3 sm:grid-cols-[3rem_minmax(0,10rem)_1fr_4rem] sm:gap-4",
							compact ? "py-0.5" : "py-2",
							me ? "bg-primary/[0.12]" : "bg-white/[0.03]",
						)}
					>
						<span
							className={cn(
								"font-mono text-lg tabular-nums",
								me ? "text-white" : "text-white/50",
							)}
						>
							{finished
								? ordinal(racer.place ?? rank)
								: started
									? `P${rank}`
									: "–"}
						</span>
						<span
							className={cn(
								"truncate text-sm",
								me ? "font-semibold text-white" : "text-white/70",
							)}
						>
							{racer.displayName}
						</span>
						<div
							className={cn(
								"relative col-span-3 row-start-2 mr-2 sm:col-span-1 sm:row-start-auto sm:mr-0",
								compact ? "h-7" : "h-9 sm:h-10",
							)}
						>
							<div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-white/10" />
							<div
								className={cn(
									"absolute left-0 top-1/2 h-1 -translate-y-1/2 rounded-full transition-[width] duration-200 ease-out",
									me
										? "bg-gradient-to-r from-primary/0 via-primary/70 to-primary shadow-[0_0_16px_hsl(var(--primary)/0.8)]"
										: "bg-gradient-to-r from-white/0 to-white/40",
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
										compact ? "h-6 w-6 ring-2" : "h-8 w-8 ring-2 sm:h-9 sm:w-9",
										me ? "ring-primary" : "ring-white/20",
									)}
								/>
							</div>
							<div
								aria-hidden
								className="absolute -right-1 top-0 h-full w-3 opacity-70 [background:repeating-conic-gradient(#fff_0_25%,#111_0_50%)_0_0/6px_6px]"
							/>
						</div>
						<span className="text-right font-mono tabular-nums text-white/80 sm:order-last">
							{Math.round(wpm)}
							<span className="ml-0.5 text-[10px] text-white/60">wpm</span>
						</span>
					</li>
				);
			})}
		</ul>
	);
}

function Readout({
	label,
	value,
	big,
}: {
	label: string;
	value: ReactNode;
	big?: boolean;
}) {
	return (
		<div>
			<p className="text-[11px] uppercase tracking-[0.18em] text-white/60">
				{label}
			</p>
			<p
				className={cn(
					"font-mono tabular-nums text-white",
					big ? "text-5xl" : "text-3xl",
				)}
			>
				{value}
			</p>
		</div>
	);
}

/**
 * The full-screen race: a dark scene that takes over the page while you race.
 * Speed lines follow your pace, mistakes flash the edges, overtakes appear as
 * banners, and chat waits in a drawer.
 */
export function RaceCockpit({
	race,
	rows,
	lanes,
	meId,
	started,
	msLeft,
	accuracy,
	mistakes,
	banner,
	sound,
	onExit,
	chat,
	children,
}: {
	race: RaceState;
	rows: Standing[];
	lanes: Standing[];
	meId?: string;
	started: boolean;
	msLeft: number | null;
	accuracy: number | null;
	/** Mistakes so far (a change flashes the screen edges). */
	mistakes: number;
	banner: { text: string; tone: "up" | "down"; at: number } | null;
	sound: { enabled: boolean; toggle: () => void };
	onExit: () => void;
	chat: ReactNode;
	/** The text to type (with its countdown). */
	children: ReactNode;
}) {
	const mine = rows.find((r) => r.racer.id === meId);
	const gap = gapToLeader(rows, meId);
	const wpm = mine?.wpm ?? 0;
	const rule = WIN_RULES[race.winRule];
	const [chatOpen, setChatOpen] = useState(false);

	// Red edge flash on each new mistake.
	const [flash, setFlash] = useState(false);
	const lastMistakes = useRef(mistakes);
	useEffect(() => {
		if (mistakes > lastMistakes.current) {
			setFlash(true);
			const t = setTimeout(() => setFlash(false), 220);
			lastMistakes.current = mistakes;
			return () => clearTimeout(t);
		}
		lastMistakes.current = mistakes;
	}, [mistakes]);

	// Overtake banners fade after a moment.
	const [shown, setShown] = useState(banner);
	useEffect(() => {
		setShown(banner);
		if (!banner) return;
		const t = setTimeout(() => setShown(null), 1600);
		return () => clearTimeout(t);
	}, [banner]);

	// Lock page scroll while the scene is up.
	useEffect(() => {
		const prev = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		return () => {
			document.body.style.overflow = prev;
		};
	}, []);

	const speedLines = Math.max(0.35, 4 - wpm / 35);

	return (
		<div
			role="dialog"
			aria-modal="true"
			aria-label={`Racing: ${race.name}`}
			className="dark fixed inset-0 z-[70] flex flex-col overflow-hidden bg-[#09080a] text-white"
		>
			{/* Scene */}
			<div aria-hidden className="pointer-events-none absolute inset-0">
				<div className="absolute inset-0 bg-[radial-gradient(70rem_40rem_at_50%_-10%,hsl(var(--primary)/0.22),transparent_60%)]" />
				<div
					className="absolute inset-0 animate-speed-lines opacity-40 [background-image:repeating-linear-gradient(90deg,transparent_0_70px,hsl(var(--primary)/0.22)_70px_72px,transparent_72px_150px)]"
					style={{ animationDuration: `${started ? speedLines : 8}s` }}
				/>
				<div
					className={cn(
						"absolute inset-0 transition-shadow duration-200",
						flash
							? "shadow-[inset_0_0_120px_20px_rgba(239,68,68,0.55)]"
							: "shadow-none",
					)}
				/>
			</div>

			{/* Top bar */}
			<header className="relative flex items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4 md:px-10">
				<div className="min-w-0">
					<p className="flex items-center gap-2 text-xs uppercase tracking-[0.18em] text-primary">
						<rule.icon className="h-3.5 w-3.5" />
						{rule.label}
						{race.winRule === "FIRST_PAST_POST" && ` · ≥ ${race.minAccuracy}%`}
					</p>
					<h1 className="truncate text-lg font-semibold">{race.name}</h1>
				</div>
				<div className="flex items-center gap-2">
					<span className="mr-1 font-mono text-2xl tabular-nums text-white/90 sm:mr-2 sm:text-3xl">
						<span className="sr-only">Time left </span>
						{msLeft === null ? "" : `${Math.ceil(msLeft / 1000)}s`}
					</span>
					<button
						type="button"
						onClick={sound.toggle}
						aria-label={
							sound.enabled ? "Mute race sounds" : "Unmute race sounds"
						}
						aria-pressed={sound.enabled}
						className="rounded-lg p-2 text-white/70 transition-colors hover:bg-white/10 hover:text-white"
					>
						{sound.enabled ? (
							<Volume2 className="h-4 w-4" />
						) : (
							<VolumeX className="h-4 w-4" />
						)}
					</button>
					<button
						type="button"
						onClick={() => setChatOpen((o) => !o)}
						aria-label="Chat"
						aria-pressed={chatOpen}
						className="rounded-lg p-2 text-white/70 transition-colors hover:bg-white/10 hover:text-white"
					>
						<MessageSquare className="h-4 w-4" />
					</button>
					<button
						type="button"
						onClick={onExit}
						className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 p-2 sm:px-3 sm:py-1.5 text-sm text-white/80 transition-colors hover:bg-white/10 hover:text-white"
					>
						<Minimize2 className="h-4 w-4" />
						<span className="sr-only sm:not-sr-only">Exit full screen</span>
					</button>
				</div>
			</header>

			{/* Track */}
			<section className="relative px-4 sm:px-6 md:px-10">
				{rows.length > lanes.length && (
					<RacePack
						rows={rows}
						meId={meId}
						className="mb-3 [&_*]:border-white/10 [&>div:first-child]:text-white/60"
					/>
				)}
				<CockpitTrack
					lanes={lanes}
					meId={meId}
					started={started}
					compact={rows.length > lanes.length}
				/>
			</section>

			{/* Text */}
			<section className="relative flex min-h-0 flex-1 items-center justify-center px-4 sm:px-6 md:px-16">
				<div className="relative w-full max-w-6xl rounded-3xl border border-white/10 bg-black/40 px-5 py-6 backdrop-blur-sm sm:px-8 sm:py-10 md:px-14">
					{children}
				</div>
				{shown && (
					<div className="pointer-events-none absolute inset-x-4 top-4 flex justify-center">
						<p
							key={shown.at}
							aria-live="polite"
							className={cn(
								"rounded-full px-5 py-2 text-center text-sm font-semibold shadow-lg animate-pop-in",
								shown.tone === "up"
									? "bg-primary text-primary-foreground"
									: "bg-white/15 text-white",
							)}
						>
							{shown.text}
						</p>
					</div>
				)}
			</section>

			{/* HUD */}
			<footer className="relative grid grid-cols-2 items-end gap-x-6 gap-y-3 px-4 pb-4 sm:px-6 sm:pb-6 md:grid-cols-[auto_repeat(4,minmax(0,1fr))] md:px-10">
				<div className="col-span-2 hidden justify-center sm:flex md:col-span-1 [&_text]:fill-white [&_svg]:h-36 [&_svg]:w-44">
					<SpeedGauge wpm={wpm} best={mine?.racer.bestWpm ?? null} />
				</div>
				<div className="sm:hidden">
					<Readout
						big
						label="speed"
						value={
							<>
								{Math.round(wpm)}
								<span className="ml-1 text-sm text-white/60">wpm</span>
							</>
						}
					/>
				</div>
				<Readout
					big
					label="position"
					value={
						mine ? (
							<>
								{mine.finished
									? ordinal(mine.racer.place ?? mine.rank)
									: started
										? `P${mine.rank}`
										: "–"}
								<span className="text-xl text-white/60">/{rows.length}</span>
							</>
						) : (
							"–"
						)
					}
				/>
				<Readout
					label={gap?.leading ? "lead" : "to leader"}
					value={
						gap ? (
							<>
								{gap.chars}
								<span className="ml-1 text-sm text-white/60">chars</span>
							</>
						) : (
							"–"
						)
					}
				/>
				<Readout
					label="accuracy"
					value={accuracy === null ? "–" : `${Math.round(accuracy)}%`}
				/>
				<div>
					<p className="flex items-center justify-between text-[11px] uppercase tracking-[0.18em] text-white/60">
						progress <Flag className="h-3.5 w-3.5" />
					</p>
					<p className="font-mono text-3xl tabular-nums">
						{Math.round(mine?.percent ?? 0)}%
					</p>
					<div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
						<div
							className="h-full rounded-full bg-primary transition-[width] duration-200"
							style={{ width: `${mine?.percent ?? 0}%` }}
						/>
					</div>
				</div>
			</footer>

			{/* Chat drawer */}
			{chatOpen && (
				<aside className="absolute bottom-4 right-4 top-20 z-10 w-80 max-w-[calc(100%-2rem)] [&>section]:h-full">
					<button
						type="button"
						onClick={() => setChatOpen(false)}
						aria-label="Close chat"
						className="absolute right-3 top-3 z-10 rounded-md p-1 text-white/60 hover:text-white"
					>
						<X className="h-4 w-4" />
					</button>
					{chat}
				</aside>
			)}
		</div>
	);
}

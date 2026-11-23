"use client";

import { MessageSquare, Minimize2, Volume2, VolumeX, X } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { SpeedGauge } from "@/features/practice/components/results/gauges";
import { cn } from "@/lib/utils";
import type { Standing } from "../lib/standings";
import { WIN_RULES } from "../rules";
import type { RaceState } from "../types";
import { LiveStandings, RaceHud } from "./race-hud";
import { RacePack } from "./race-pack";
import { RaceTrack } from "./race-track";

/**
 * The full-screen race. Same look as the rest of the site (theme tokens,
 * cards, rails), with the navbar and footer out of the way: standings on
 * the left, track and text in the middle, speed and stats on the right.
 * Faint speed lines follow your pace, mistakes ring the text card, and
 * overtakes show as a short banner.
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
	/** Mistakes so far (a change flashes the text card). */
	mistakes: number;
	banner: { text: string; tone: "up" | "down"; at: number } | null;
	sound: { enabled: boolean; toggle: () => void };
	onExit: () => void;
	chat: ReactNode;
	/** The text to type (with its countdown). */
	children: ReactNode;
}) {
	const mine = rows.find((r) => r.racer.id === meId);
	const wpm = mine?.wpm ?? 0;
	const rule = WIN_RULES[race.winRule];
	const [chatOpen, setChatOpen] = useState(false);

	// Ring the text card on each new mistake.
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

	// Lock page scroll while the race is up.
	useEffect(() => {
		const prev = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		return () => {
			document.body.style.overflow = prev;
		};
	}, []);

	const speedLines = Math.max(0.5, 5 - wpm / 30);

	return (
		<div
			role="dialog"
			aria-modal="true"
			aria-label={`Racing: ${race.name}`}
			className="fixed inset-0 z-[70] flex flex-col overflow-y-auto bg-background text-foreground"
		>
			{/* Faint speed lines in the accent color; still with reduce motion. */}
			<div
				aria-hidden
				className="pointer-events-none fixed inset-0 animate-speed-lines [background-image:repeating-linear-gradient(90deg,transparent_0_140px,hsl(var(--primary)/0.07)_140px_142px,transparent_142px_260px)] motion-reduce:animate-none"
				style={{ animationDuration: `${started ? speedLines : 10}s` }}
			/>

			<header className="sticky top-0 z-10 border-b border-border/70 bg-background/80 backdrop-blur-md">
				<div className="container flex h-14 items-center gap-3">
					<div className="min-w-0 flex-1">
						<p className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wider text-primary">
							<rule.icon className="h-3.5 w-3.5" />
							{rule.label}
							{race.winRule === "FIRST_PAST_POST" &&
								` · ≥ ${race.minAccuracy}%`}
						</p>
						<h1 className="truncate text-sm font-semibold">{race.name}</h1>
					</div>
					<p className="font-mono text-2xl tabular-nums">
						<span className="sr-only">Time left </span>
						{msLeft === null ? "" : `${Math.ceil(msLeft / 1000)}s`}
					</p>
					<div className="flex flex-1 items-center justify-end gap-1">
						<Button
							variant="ghost"
							size="icon"
							onClick={sound.toggle}
							aria-label={
								sound.enabled ? "Mute race sounds" : "Unmute race sounds"
							}
							aria-pressed={sound.enabled}
						>
							{sound.enabled ? (
								<Volume2 className="h-4 w-4" />
							) : (
								<VolumeX className="h-4 w-4" />
							)}
						</Button>
						<Button
							variant="ghost"
							size="icon"
							onClick={() => setChatOpen((o) => !o)}
							aria-label="Chat"
							aria-pressed={chatOpen}
						>
							<MessageSquare className="h-4 w-4" />
						</Button>
						<Button variant="outline" size="sm" onClick={onExit}>
							<Minimize2 className="h-4 w-4 sm:mr-1.5" />
							<span className="sr-only sm:not-sr-only">Exit full screen</span>
						</Button>
					</div>
				</div>
			</header>

			<div className="container relative grid flex-1 grid-cols-[minmax(0,1fr)] gap-5 py-5 lg:grid-cols-[16rem_minmax(0,1fr)] xl:grid-cols-[17rem_minmax(0,1fr)_18rem]">
				<aside className="order-3 lg:order-none lg:self-start">
					<LiveStandings rows={rows} meId={meId} started={started} />
				</aside>

				<div className="order-1 min-w-0 space-y-5 lg:order-none">
					<section
						aria-label="Track"
						className="rounded-2xl border bg-card p-4"
					>
						{rows.length > lanes.length && (
							<RacePack rows={rows} meId={meId} className="mb-3" />
						)}
						<RaceTrack lanes={lanes} meId={meId} started={started} />
					</section>

					<section
						aria-label="Race text"
						className={cn(
							"relative rounded-2xl border bg-card px-5 py-8 transition-shadow duration-200 sm:px-8 md:px-12 md:py-12",
							flash && "ring-2 ring-error/70",
						)}
					>
						{shown && (
							<div className="pointer-events-none absolute inset-x-4 -top-4 z-10 flex justify-center">
								<p
									key={shown.at}
									aria-live="polite"
									className={cn(
										"rounded-full border px-4 py-1.5 text-sm font-medium shadow-md animate-pop-in",
										shown.tone === "up"
											? "border-primary/40 bg-primary text-primary-foreground"
											: "bg-popover text-popover-foreground",
									)}
								>
									{shown.text}
								</p>
							</div>
						)}
						{children}
					</section>
				</div>

				<aside className="order-2 space-y-4 lg:col-start-2 lg:order-none xl:col-start-auto xl:self-start">
					<div className="hidden justify-center rounded-2xl border bg-card p-4 xl:flex">
						<SpeedGauge wpm={wpm} best={mine?.racer.bestWpm ?? null} />
					</div>
					<RaceHud
						rows={rows}
						meId={meId}
						accuracy={accuracy}
						msLeft={msLeft}
						started={started}
						className="grid-cols-3 gap-2 sm:gap-3 xl:grid-cols-2 2xl:grid-cols-2"
					/>
				</aside>
			</div>

			{chatOpen && (
				<aside
					aria-label="Race chat"
					className="fixed bottom-0 right-0 top-14 z-20 flex w-80 max-w-full flex-col border-l bg-background shadow-xl animate-in slide-in-from-right"
				>
					<Button
						variant="ghost"
						size="icon"
						onClick={() => setChatOpen(false)}
						aria-label="Close chat"
						className="absolute right-4 top-4 z-10 h-7 w-7"
					>
						<X className="h-4 w-4" />
					</Button>
					<div className="min-h-0 flex-1 p-3 [&>section]:h-full [&>section]:border-0 [&>section]:bg-transparent">
						{chat}
					</div>
				</aside>
			)}
		</div>
	);
}

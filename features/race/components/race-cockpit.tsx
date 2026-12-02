"use client";

import { Minimize2, Volume2, VolumeX } from "lucide-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Rail } from "@/features/shared/components/filters";
import { LogoMark } from "@/features/shared/components/Logo";
import { cn } from "@/lib/utils";
import type { Standing } from "../lib/standings";
import { describeRace, WIN_RULES } from "../rules";
import type { RaceState } from "../types";
import { LiveStandings, RaceGap, RaceStrip } from "./race-hud";
import { RacePack } from "./race-pack";
import { RaceTrack } from "./race-track";

/**
 * The full-screen race. It is the practice page with the race around it:
 * a navbar-shaped header, standings on the left, the track and the text
 * card (with the same strip underneath) in the middle, the rules and chat
 * on the right. Mistakes ring the text card, and overtakes show as a short
 * note above it.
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
	const rule = WIN_RULES[race.winRule];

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

	// Overtake notes fade after a moment.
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

	return (
		<div
			role="dialog"
			aria-modal="true"
			aria-label={`Racing: ${race.name}`}
			className="fixed inset-0 z-[70] flex flex-col overflow-y-auto bg-background text-foreground"
		>
			<header className="sticky top-0 z-10 border-b border-border/70 bg-background/80 backdrop-blur-md supports-[backdrop-filter]:bg-background/65">
				<div className="container flex h-14 items-center gap-4">
					<div className="flex min-w-0 flex-1 items-center gap-3">
						<LogoMark className="shrink-0" />
						<span aria-hidden className="h-5 w-px bg-border" />
						<h1 className="truncate text-sm font-medium">{race.name}</h1>
					</div>
					<div className="flex items-center gap-1">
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
						<Button variant="outline" size="sm" onClick={onExit}>
							<Minimize2 className="h-4 w-4 sm:mr-1.5" />
							<span className="sr-only sm:not-sr-only">Exit full screen</span>
						</Button>
					</div>
				</div>
			</header>

			<div className="container grid flex-1 grid-cols-[minmax(0,1fr)] gap-6 py-6 md:py-8 lg:grid-cols-[14rem_minmax(0,1fr)] xl:grid-cols-[16rem_minmax(0,1fr)_19rem]">
				<aside className="order-2 space-y-4 lg:order-none lg:self-start">
					<LiveStandings rows={rows} meId={meId} started={started} />
				</aside>

				<div className="order-1 min-w-0 space-y-6 lg:order-none">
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
							"relative rounded-2xl border bg-card transition-shadow duration-200",
							flash && "ring-2 ring-error/70",
						)}
					>
						{shown && (
							<div className="pointer-events-none absolute inset-x-4 -top-4 z-20 flex justify-center">
								<p
									key={shown.at}
									aria-live="polite"
									className={cn(
										"rounded-full border px-4 py-1.5 text-sm font-medium shadow-sm animate-pop-in",
										shown.tone === "up"
											? "border-primary/40 bg-primary text-primary-foreground"
											: "bg-popover text-popover-foreground",
									)}
								>
									{shown.text}
								</p>
							</div>
						)}
						<div className="flex min-h-[15rem] items-center px-6 pb-6 pt-7 md:px-10 md:pb-8 md:pt-10 2xl:min-h-[18rem]">
							<div className="w-full">{children}</div>
						</div>
						<RaceStrip
							rows={rows}
							meId={meId}
							accuracy={accuracy}
							msLeft={msLeft}
							started={started}
						/>
					</section>
				</div>

				<aside className="order-3 space-y-4 lg:col-start-2 lg:order-none xl:col-start-auto xl:self-start">
					<Rail title="How this race is won">
						<p className="flex items-center gap-2 text-sm font-medium">
							<rule.icon className="h-4 w-4 text-primary" />
							{rule.label}
						</p>
						<p className="mt-1 text-sm text-muted-foreground">{rule.explain}</p>
						<p className="mt-2 text-xs text-subtle">{describeRace(race)}</p>
						<div className="mt-3 border-t pt-3">
							<RaceGap rows={rows} meId={meId} started={started} />
						</div>
					</Rail>
					{chat}
				</aside>
			</div>
		</div>
	);
}

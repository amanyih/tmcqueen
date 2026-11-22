"use client";

import { Crown, LogOut, Play, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PickYourCar } from "@/features/shared/components/avatar-picker";
import { cn } from "@/lib/utils";
import { levelOf } from "../rules";
import type { RaceState } from "../types";
import { RacerAvatar } from "./racer-avatar";

/** The starting grid: one card per racer, open seats, and the start bar. */
export function LobbySeats({
	race,
	meId,
	onStart,
	onLeave,
	onCancel,
}: {
	race: RaceState;
	meId?: string;
	onStart: () => void;
	onLeave: () => void;
	onCancel: () => void;
}) {
	const isHost = race.host.id === meId;
	const isParticipant = race.participants.some((p) => p.id === meId);
	const enough = race.participants.length >= 2;
	const seats = Math.max(4, Math.min(8, race.participants.length + 1));
	const bests = race.participants.map((p) => p.bestWpm ?? 0);
	const gridAvg = bests.length
		? Math.round(bests.reduce((a, b) => a + b, 0) / bests.length)
		: 0;
	const seed = [...race.participants].sort(
		(a, b) => (b.bestWpm ?? 0) - (a.bestWpm ?? 0),
	)[0];

	return (
		<section aria-label="Lobby" className="space-y-4">
			<div className="flex flex-wrap items-baseline justify-between gap-2">
				<h2 className="text-sm font-semibold">
					Starting grid{" "}
					<span className="font-mono text-xs font-normal text-subtle">
						{race.participants.length} racer
						{race.participants.length === 1 ? "" : "s"}
					</span>
				</h2>
				<p className="text-xs text-muted-foreground">
					Grid average {gridAvg} wpm
					{seed &&
						(seed.bestWpm ?? 0) > 0 &&
						` · fastest on paper: ${seed.displayName} (${seed.bestWpm})`}
				</p>
			</div>

			<ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-4">
				{Array.from({ length: seats }, (_, i) => {
					const racer = race.participants[i];
					if (!racer) {
						return (
							<li
								key={`seat-${i}`}
								className="flex min-h-[7.5rem] flex-col items-center justify-center gap-1 rounded-2xl border border-dashed text-subtle"
							>
								<span className="font-mono text-xs">P{i + 1}</span>
								<span className="text-xs">Open seat</span>
							</li>
						);
					}
					const me = racer.id === meId;
					return (
						<li
							key={racer.id}
							className={cn(
								"relative flex min-h-[7.5rem] flex-col justify-between gap-3 rounded-2xl border bg-card p-4 animate-pop-in",
								me &&
									"border-primary/50 shadow-[0_0_0_3px_hsl(var(--primary)/0.08)]",
							)}
						>
							<div className="flex items-center justify-between">
								{me ? (
									<PickYourCar
										name={racer.displayName}
										avatar={racer.avatar}
										className="-ml-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
									/>
								) : (
									<span className="font-mono text-xs text-subtle">
										P{i + 1}
									</span>
								)}
								<span className="flex items-center gap-1.5">
									{racer.id === race.host.id && (
										<Crown
											className="h-3.5 w-3.5 text-gold"
											aria-label="host"
										/>
									)}
									<span
										className={cn(
											"h-2 w-2 rounded-full",
											racer.connected
												? "bg-emerald-500"
												: "bg-muted-foreground/40",
										)}
									>
										<span className="sr-only">
											{racer.connected ? "online" : "offline"}
										</span>
									</span>
								</span>
							</div>
							<div className="flex items-center gap-3">
								<RacerAvatar racer={racer} className="h-11 w-11" />
								<span className="min-w-0">
									<span className="block truncate font-medium">
										{racer.displayName}
										{me && (
											<span className="ml-1 text-xs font-normal text-primary">
												you
											</span>
										)}
									</span>
									{racer.username && (
										<span className="block truncate text-xs text-muted-foreground">
											@{racer.username}
										</span>
									)}
								</span>
							</div>
							<dl className="grid grid-cols-3 gap-1 border-t pt-2.5 text-center">
								{[
									["best", racer.bestWpm ?? 0],
									["level", levelOf(racer.xp ?? 0)],
									["wins", `${racer.wins ?? 0}/${racer.races ?? 0}`],
								].map(([label, value]) => (
									<div key={label}>
										<dd className="font-mono text-sm tabular-nums">{value}</dd>
										<dt className="text-[10px] uppercase tracking-wider text-subtle">
											{label}
										</dt>
									</div>
								))}
							</dl>
						</li>
					);
				})}
			</ol>

			<div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border bg-card px-4 py-3">
				<p className="text-sm text-muted-foreground">
					{isHost
						? enough
							? "Everyone in? Start when you're ready."
							: "Invite a friend or share the link, then start when they're in."
						: "Waiting for the host to start the race."}
				</p>
				<div className="flex items-center gap-2">
					{isHost && (
						<>
							<Button variant="ghost" onClick={onCancel}>
								<XCircle className="mr-2 h-4 w-4" /> Cancel race
							</Button>
							<Button onClick={onStart} disabled={!enough} size="lg">
								<Play className="mr-2 h-4 w-4" /> Start race
							</Button>
						</>
					)}
					{isParticipant && !isHost && (
						<Button variant="outline" onClick={onLeave}>
							<LogOut className="mr-2 h-4 w-4" /> Leave
						</Button>
					)}
				</div>
			</div>
		</section>
	);
}

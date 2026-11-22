"use client";

import { Zap } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { RaceListItem, RacePulse } from "../types";
import { NewRaceButton } from "./new-race-button";

const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;

const STREAKS = [
	{ top: "18%", delay: "0s", duration: "2.4s", width: "18rem" },
	{ top: "42%", delay: "1.1s", duration: "3.1s", width: "11rem" },
	{ top: "63%", delay: "0.5s", duration: "2.2s", width: "24rem" },
	{ top: "82%", delay: "1.7s", duration: "2.9s", width: "14rem" },
];

function Counter({
	value,
	label,
	live,
}: {
	value: number | undefined;
	label: string;
	live?: boolean;
}) {
	return (
		<div>
			<p className="flex items-center gap-2 text-xs uppercase tracking-wider text-white/55">
				{live && (
					<span className="relative flex h-2 w-2">
						<span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
						<span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
					</span>
				)}
				{label}
			</p>
			<p className="mt-1 font-mono text-4xl font-medium tabular-nums text-white md:text-5xl">
				{value ?? "–"}
			</p>
		</div>
	);
}

/**
 * The top of the races page: always-dark pit lane with moving speed lines,
 * live counts and the ways in (new race, quick join, paste a link).
 */
export function RaceHero({
	pulse,
	races,
	signedIn,
}: {
	pulse?: RacePulse;
	races: RaceListItem[];
	signedIn: boolean;
}) {
	const router = useRouter();
	const [link, setLink] = useState("");
	const linkId = link.match(UUID)?.[0];
	// The busiest open public lobby is the most fun to drop into.
	const quick = races
		.filter((r) => r.status === "WAITING" && r.isPublic)
		.sort((a, b) => b.participantCount - a.participantCount)[0];

	return (
		<section className="dark relative isolate overflow-hidden rounded-3xl bg-[#0c0b0b] text-white">
			<div
				aria-hidden
				className="absolute inset-0 -z-10 animate-speed-lines opacity-60 [background-image:repeating-linear-gradient(90deg,transparent_0_60px,hsl(var(--primary)/0.16)_60px_62px,transparent_62px_130px)]"
			/>
			<div
				aria-hidden
				className="absolute inset-0 -z-10 bg-[radial-gradient(60rem_22rem_at_15%_120%,hsl(var(--primary)/0.35),transparent_60%)]"
			/>
			{STREAKS.map((s) => (
				<span
					key={s.top}
					aria-hidden
					className="absolute -z-10 h-px animate-streak bg-gradient-to-r from-transparent via-primary to-transparent motion-reduce:hidden"
					style={{
						top: s.top,
						width: s.width,
						animationDelay: s.delay,
						animationDuration: s.duration,
					}}
				/>
			))}

			<div className="grid gap-10 p-6 md:p-10 lg:grid-cols-[1.2fr_1fr] lg:items-end">
				<div className="space-y-6">
					<div className="space-y-3">
						<p className="inline-flex items-center gap-2 rounded-full border border-white/15 px-3 py-1 text-xs uppercase tracking-wider text-white/70">
							<Zap className="h-3.5 w-3.5 text-primary" /> Typing McQueen · live
							races
						</p>
						<h1 className="text-4xl font-semibold leading-[1.05] tracking-tight md:text-5xl">
							Lights out
							<br />
							<span className="text-primary">and away we go.</span>
						</h1>
					</div>
					<div className="flex flex-wrap gap-3">
						{signedIn ? (
							<>
								<NewRaceButton size="lg" className="h-12 px-6 text-base" />
								{quick && (
									<Button
										size="lg"
										variant="outline"
										className="h-12 border-white/25 bg-white/5 px-6 text-base text-white hover:bg-white/10 hover:text-white"
										onClick={() =>
											router.push(`/typing/race/${quick.id}?join=1`)
										}
									>
										Quick join
										<span className="ml-2 font-mono text-xs text-white/60">
											{quick.participantCount} waiting
										</span>
									</Button>
								)}
							</>
						) : (
							<Button asChild size="lg" className="h-12 px-6 text-base">
								<Link href="/login?callbackURL=/typing/race">
									Sign in to race
								</Link>
							</Button>
						)}
					</div>
					<form
						className="flex max-w-md gap-2"
						onSubmit={(e) => {
							e.preventDefault();
							if (linkId) router.push(`/typing/race/${linkId}`);
						}}
					>
						<Input
							aria-label="Race link"
							placeholder="Got a link? Paste it here"
							value={link}
							onChange={(e) => setLink(e.target.value)}
							className="border-white/15 bg-white/5 text-white placeholder:text-white/40"
						/>
						<Button
							type="submit"
							variant="outline"
							disabled={!linkId}
							className="border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white"
						>
							Go
						</Button>
					</form>
				</div>
				<div className="grid grid-cols-3 gap-6 rounded-2xl border border-white/10 bg-white/[0.04] p-5 backdrop-blur">
					<Counter value={pulse?.racing} label="On track" live />
					<Counter value={pulse?.open} label="Open grids" />
					<Counter value={pulse?.racersOnline} label="Racers in" />
				</div>
			</div>
		</section>
	);
}

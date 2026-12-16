"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, BellOff, Eye, Loader2, LogIn, Trophy } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { get, post } from "@/lib/api-client";
import { ensureRacer } from "@/lib/guest";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store";
import type { RaceState } from "../types";
import { RacerAvatar } from "./racer-avatar";

export type GrandPrixStatus = {
	date: string;
	name: string;
	opensAt: string;
	startsAt: string;
	state: "upcoming" | "open" | "racing" | "finished" | "cancelled";
	raceId: string | null;
	racers: number;
	signups: number;
	reminded: boolean;
	joined: boolean;
	last: {
		raceId: string;
		date: string;
		wpm: number;
		username: string;
		displayName: string;
		avatar: string;
	} | null;
};

export const grandPrixKey = ["grand-prix"];

/** "2h 14m", "12:04", "0:09". */
export function untilLabel(ms: number) {
	const s = Math.max(0, Math.ceil(ms / 1000));
	if (s >= 3600) {
		const h = Math.floor(s / 3600);
		return `${h}h ${Math.floor((s % 3600) / 60)}m`;
	}
	return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

const utcTime = (iso: string) => `${iso.slice(11, 16)} UTC`;

function useNow(ms = 1000) {
	const [now, setNow] = useState(() => Date.now());
	useEffect(() => {
		const t = setInterval(() => setNow(Date.now()), ms);
		return () => clearInterval(t);
	}, [ms]);
	return now;
}

/**
 * The daily Grand Prix on the races page: when it is, a countdown, who's
 * in, and the one thing to do right now (ask for a reminder, join, watch).
 * Arriving with ?grandPrix=1 (from the reminder) joins as soon as it's open.
 */
export function GrandPrixCard() {
	const router = useRouter();
	const search = useSearchParams();
	const queryClient = useQueryClient();
	const signedIn = useAuthStore((s) => s.isAuthenticated);
	const now = useNow();
	const status = useQuery({
		queryKey: [...grandPrixKey, signedIn],
		queryFn: () => get<GrandPrixStatus>("/grand-prix"),
		refetchInterval: 15_000,
	});
	const gp = status.data;

	const join = useMutation({
		mutationFn: async () => {
			await ensureRacer();
			return post<object, RaceState>("/grand-prix/join", {});
		},
		onSuccess: (race) => router.push(`/typing/race/${race.id}`),
		onError: (error) =>
			toast.error("Could not join the Grand Prix", {
				description: error instanceof Error ? error.message : undefined,
			}),
	});
	const remind = useMutation({
		mutationFn: (on: boolean) =>
			post<{ on: boolean }, { reminded: boolean }>("/grand-prix/remind", {
				on,
			}),
		onSuccess: ({ reminded }) => {
			queryClient.invalidateQueries({ queryKey: grandPrixKey });
			toast.success(
				reminded
					? "We'll let you know when the lobby opens"
					: "Reminder turned off",
			);
		},
		onError: (error) =>
			toast.error("Could not save the reminder", {
				description: error instanceof Error ? error.message : undefined,
			}),
	});

	// From the "lobby is open" notification: straight in.
	const autoJoined = useRef(false);
	const wantsIn = search.get("grandPrix") === "1";
	useEffect(() => {
		if (!wantsIn || autoJoined.current || gp?.state !== "open") return;
		autoJoined.current = true;
		join.mutate();
	}, [wantsIn, gp?.state, join]);

	if (status.isLoading) {
		return <div className="h-28 animate-pulse rounded-2xl bg-muted" />;
	}
	if (!gp) return null;

	const opensIn = Date.parse(gp.opensAt) - now;
	const startsIn = Date.parse(gp.startsAt) - now;
	const state = gp.state === "upcoming" && opensIn <= 0 ? "open" : gp.state;

	const headline =
		state === "upcoming"
			? `Lobby opens in ${untilLabel(opensIn)}`
			: state === "open"
				? startsIn > 0
					? `Starts in ${untilLabel(startsIn)}`
					: "Starting…"
				: state === "racing"
					? "Racing now"
					: state === "finished"
						? "Today's is over"
						: "Today's didn't run";

	return (
		<section
			aria-label="Daily Grand Prix"
			className={cn(
				"rounded-2xl border bg-card p-4 sm:p-5",
				state === "open" && "border-gold/50 bg-gold/[0.04]",
			)}
		>
			<div className="flex flex-wrap items-center gap-4">
				<div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gold/15 text-gold">
					<Trophy className="h-6 w-6" />
				</div>
				<div className="min-w-0 flex-1">
					<p className="text-xs uppercase tracking-wider text-subtle">
						Daily Grand Prix · {utcTime(gp.startsAt)}
					</p>
					<p
						className="text-xl font-semibold tabular-nums"
						data-testid="grand-prix-clock"
					>
						{headline}
					</p>
					<p className="text-xs text-muted-foreground">
						{state === "upcoming"
							? `One race a day for everyone, rated. ${gp.signups} asked to be reminded.`
							: state === "open"
								? `${gp.racers} ${gp.racers === 1 ? "racer" : "racers"} in the lobby. It starts by itself; ghosts fill empty seats.`
								: state === "racing" || state === "finished"
									? `${gp.racers} ${gp.racers === 1 ? "racer" : "racers"} lined up.`
									: "Nobody was in the lobby at the start. Same time tomorrow."}
					</p>
				</div>

				<div className="flex shrink-0 flex-wrap gap-2">
					{state === "upcoming" &&
						(signedIn ? (
							<Button
								variant={gp.reminded ? "outline" : "default"}
								disabled={remind.isPending}
								onClick={() => remind.mutate(!gp.reminded)}
							>
								{remind.isPending ? (
									<Loader2 className="mr-2 h-4 w-4 animate-spin" />
								) : gp.reminded ? (
									<BellOff className="mr-2 h-4 w-4" />
								) : (
									<Bell className="mr-2 h-4 w-4" />
								)}
								{gp.reminded ? "Reminder on" : "Remind me"}
							</Button>
						) : (
							<Button variant="outline" asChild>
								<Link href="/login?callbackURL=/typing/race">
									Sign in for a reminder
								</Link>
							</Button>
						))}
					{state === "open" &&
						(gp.joined && gp.raceId ? (
							<Button asChild>
								<Link href={`/typing/race/${gp.raceId}`}>
									Back to the lobby
								</Link>
							</Button>
						) : (
							<Button disabled={join.isPending} onClick={() => join.mutate()}>
								{join.isPending ? (
									<Loader2 className="mr-2 h-4 w-4 animate-spin" />
								) : (
									<LogIn className="mr-2 h-4 w-4" />
								)}
								Join the Grand Prix
							</Button>
						))}
					{(state === "racing" || state === "finished") && gp.raceId && (
						<Button variant="outline" asChild>
							<Link href={`/typing/race/${gp.raceId}`}>
								<Eye className="mr-2 h-4 w-4" />
								{state === "racing" ? "Watch" : "Results"}
							</Link>
						</Button>
					)}
				</div>
			</div>

			{gp.last && (
				<Link
					href={`/typing/race/${gp.last.raceId}`}
					className="mt-3 flex items-center gap-2 border-t pt-3 text-xs text-muted-foreground hover:text-foreground"
					data-testid="grand-prix-last"
				>
					<span>Last winner</span>
					<RacerAvatar
						racer={{ displayName: gp.last.displayName, avatar: gp.last.avatar }}
						className="h-5 w-5"
					/>
					<span className="font-medium text-foreground">
						{gp.last.displayName}
					</span>
					<span className="font-mono">{Math.round(gp.last.wpm)} wpm</span>
					<span className="text-subtle">· {gp.last.date}</span>
				</Link>
			)}
		</section>
	);
}

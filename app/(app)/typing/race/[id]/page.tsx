"use client";

import {
	ArrowLeft,
	Crown,
	Flag,
	Loader2,
	LogOut,
	Play,
	Volume2,
	VolumeX,
	WifiOff,
	XCircle,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { TypingArea, TypingInput } from "@/features/practice/components";
import {
	caretPosition,
	typedText,
} from "@/features/practice/engine/typing-engine";
import { useTypingSession } from "@/features/practice/hooks/use-typing-session";
import {
	LiveChat,
	LivePosition,
	LobbyInvite,
	RaceCountdown,
	RaceFinish,
	RacerAvatar,
	RaceSetup,
	RaceTrack,
} from "@/features/race/components";
import { useRace, useServerCountdown } from "@/features/race/hooks/use-race";
import { useRaceSound } from "@/features/race/lib/sound";
import { ordinal, standings } from "@/features/race/lib/standings";
import type { RaceState } from "@/features/race/types";
import { keyTick } from "@/features/shared/lib/key-sound";
import { usePreferences } from "@/features/shared/store/preferences";
import { del, post } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store";

const statusText: Record<RaceState["status"], string> = {
	WAITING: "Waiting for racers",
	COUNTDOWN: "Get ready",
	RUNNING: "Racing",
	FINISHED: "Finished",
	CANCELLED: "Cancelled",
};

const statusDot: Record<RaceState["status"], string> = {
	WAITING: "bg-success",
	COUNTDOWN: "bg-gold animate-pulse",
	RUNNING: "bg-primary animate-pulse",
	FINISHED: "bg-subtle",
	CANCELLED: "bg-subtle",
};

function Lobby({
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

	return (
		<section className="space-y-6 animate-fade-up" aria-label="Lobby">
			<div className="flex items-baseline justify-between">
				<h2 className="text-sm font-medium">
					Racers ({race.participants.length})
				</h2>
				<p className="text-xs text-muted-foreground">
					{enough ? "Ready when the host is" : "Need at least 2 racers"}
				</p>
			</div>
			<ul className="grid gap-2 sm:grid-cols-2">
				{race.participants.map((racer) => (
					<li
						key={racer.id}
						className={cn(
							"flex items-center gap-3 rounded-lg border px-3 py-2.5",
							racer.id === meId && "border-primary/40",
						)}
					>
						<span className="relative">
							<RacerAvatar racer={racer} />
							<span
								className={cn(
									"absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full ring-2 ring-background",
									racer.connected ? "bg-success" : "bg-subtle",
								)}
							>
								<span className="sr-only">
									{racer.connected ? "online" : "offline"}
								</span>
							</span>
						</span>
						<span className="min-w-0 flex-1">
							<span className="block truncate text-sm font-medium">
								{racer.displayName}
								{racer.id === meId && (
									<span className="ml-1 text-xs font-normal text-subtle">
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
						{racer.id === race.host.id && (
							<Crown className="h-4 w-4 text-gold" aria-label="host" />
						)}
						{!racer.connected && (
							<WifiOff className="h-4 w-4 text-subtle" aria-label="offline" />
						)}
					</li>
				))}
				<li className="flex items-center justify-center rounded-lg border border-dashed px-3 py-2.5 text-sm text-subtle">
					Waiting for more…
				</li>
			</ul>
			<div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface px-4 py-3">
				<p className="text-sm text-muted-foreground">
					{isHost
						? enough
							? "Everyone in? Start the race — a short countdown follows."
							: "Invite a friend or share the link, then start when they're in."
						: "Waiting for the host to start the race."}
				</p>
				<div className="flex items-center gap-2">
					{isHost && (
						<>
							<Button variant="ghost" onClick={onCancel}>
								<XCircle className="mr-2 h-4 w-4" /> Cancel race
							</Button>
							<Button onClick={onStart} disabled={!enough}>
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
			<div className="grid gap-4 md:grid-cols-2">
				<RaceSetup race={race} editable={isHost} />
				{isParticipant && <LobbyInvite race={race} />}
			</div>
		</section>
	);
}

/** Shown to someone who opened a lobby (e.g. from an invite) but isn't in it. */
function JoinPrompt({
	race,
	onJoin,
}: {
	race: RaceState;
	onJoin: () => Promise<void>;
}) {
	const [joining, setJoining] = useState(false);
	const invited = race.invitedUsers.length > 0;
	return (
		<section
			className="relative overflow-hidden rounded-2xl border bg-card p-6 animate-fade-up md:p-8"
			aria-label="Join this race"
		>
			<div
				aria-hidden
				className="pointer-events-none absolute -right-8 top-0 h-full w-40 -skew-x-12 bg-[repeating-linear-gradient(90deg,hsl(var(--primary)/0.12)_0_10px,transparent_10px_24px)]"
			/>
			<div className="relative space-y-5">
				<div>
					<p className="text-sm text-muted-foreground">
						{invited ? "You've been invited to line up" : "Open lobby"}
					</p>
					<h2 className="mt-1 text-2xl font-semibold tracking-tight">
						Join {race.name}?
					</h2>
					<p className="mt-1 text-sm text-muted-foreground">
						Hosted by {race.host.displayName} · {race.subMode} words ·{" "}
						<span className="capitalize">{race.language}</span> ·{" "}
						{race.participants.length} on the grid
					</p>
				</div>
				<div className="flex -space-x-2">
					{race.participants.slice(0, 8).map((racer) => (
						<RacerAvatar
							key={racer.id}
							racer={racer}
							className="h-9 w-9 ring-2 ring-card"
						/>
					))}
				</div>
				<div className="flex flex-wrap gap-2">
					<Button
						size="lg"
						disabled={joining}
						onClick={async () => {
							setJoining(true);
							await onJoin();
							setJoining(false);
						}}
					>
						{joining ? (
							<Loader2 className="mr-2 h-4 w-4 animate-spin" />
						) : (
							<Play className="mr-2 h-4 w-4" />
						)}
						Join race
					</Button>
					<Button size="lg" variant="ghost" asChild>
						<Link href="/typing/race">Not now</Link>
					</Button>
				</div>
			</div>
		</section>
	);
}

export default function RacePage() {
	const { id: raceId } = useParams<{ id: string }>();
	const router = useRouter();
	const meId = useAuthStore((s) => s.user?.id);
	const {
		race,
		progress,
		messages,
		connection,
		error,
		clockOffset,
		join,
		start,
		leave,
		finish,
		sendProgress,
		sendMessage,
	} = useRace(raceId);

	const words = useMemo(
		() => (race?.text ? race.text.split(" ") : []),
		[race?.text],
	);
	const {
		state: typing,
		type,
		backspace,
	} = useTypingSession({
		resetKey: race?.text ?? "",
		loadText: () => words,
	});

	// "Quick join" from the races page is an explicit choice: join straight away.
	const searchParams = useSearchParams();
	const autoJoined = useRef(false);
	useEffect(() => {
		if (
			autoJoined.current ||
			searchParams.get("join") !== "1" ||
			connection !== "connected" ||
			race?.status !== "WAITING" ||
			!meId ||
			race.participants.some((p) => p.id === meId)
		)
			return;
		autoJoined.current = true;
		void join();
	}, [searchParams, connection, race, meId, join]);

	const sound = useRaceSound();
	const keySound = usePreferences((s) => s.keySound);
	const [rematching, setRematching] = useState(false);
	const me = race?.participants.find((p) => p.id === meId);
	const running = race?.status === "RUNNING";
	const [submitting, setSubmitting] = useState(false);
	const doneTyping = typing.finishedAt !== null || me?.finished === true;
	const canType = running && !!me && !doneTyping && !submitting;

	const toStart = useServerCountdown(
		race?.status === "COUNTDOWN" ? race.startTime : null,
		clockOffset,
	);
	const toEnd = useServerCountdown(
		running ? (race?.endsAt ?? null) : null,
		clockOffset,
	);

	// Stream progress while racing.
	const position = caretPosition(typing);
	useEffect(() => {
		if (running && me && position > 0) sendProgress(position);
	}, [running, me, position, sendProgress]);

	// Submit once the last character is typed.
	const submitted = useRef<string | null>(null);
	useEffect(() => {
		if (!race || typing.finishedAt === null || submitted.current === race.id)
			return;
		submitted.current = race.id;
		setSubmitting(true);
		const mistakes = typing.keystrokes.filter((k) => !k.correct).length;
		void finish(typedText(typing), mistakes).then((ack) => {
			setSubmitting(false);
			if (!ack.ok) {
				toast.error("Your finish was not accepted", { description: ack.error });
			}
		});
	}, [race, typing, finish]);

	const textLength = race ? Array.from(race.text).length : 0;
	const rows = useMemo(
		() => (race ? standings(race.participants, progress, textLength) : []),
		[race, progress, textLength],
	);
	// Lanes keep the join order; ranks come from the live standings.
	const lanes = useMemo(
		() =>
			(race?.participants ?? [])
				.map((p) => rows.find((r) => r.racer.id === p.id))
				.filter((r) => r !== undefined),
		[race?.participants, rows],
	);

	const handleRematch = async () => {
		setRematching(true);
		try {
			const next = await post<object, RaceState>(`/race/${raceId}/rematch`, {});
			router.push(`/typing/race/${next.id}`);
		} catch (err) {
			setRematching(false);
			toast.error("Could not start a rematch", {
				description: err instanceof Error ? err.message : undefined,
			});
		}
	};

	const handleStart = async () => {
		const ack = await start();
		if (!ack.ok)
			toast.error("Could not start the race", { description: ack.error });
	};
	const handleLeave = async () => {
		await leave();
		router.push("/typing/race");
	};
	const handleCancel = async () => {
		try {
			await del(`/race/${raceId}`);
		} catch (err) {
			toast.error("Could not cancel", {
				description: err instanceof Error ? err.message : undefined,
			});
		}
	};

	if (!race) {
		return (
			<main className="container py-10">
				{error ? (
					<div className="space-y-4">
						<p className="text-destructive">{error}</p>
						<Button variant="outline" asChild>
							<Link href="/typing/race">
								<ArrowLeft className="mr-2 h-4 w-4" /> Back to races
							</Link>
						</Button>
					</div>
				) : (
					<p className="flex items-center gap-2 text-muted-foreground">
						<Loader2 className="h-4 w-4 animate-spin" /> Loading race...
					</p>
				)}
			</main>
		);
	}

	const myPlace = me?.place ?? null;

	return (
		<main className="container grid grid-cols-1 gap-10 py-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
			<section className="min-w-0 space-y-8">
				<header className="space-y-3">
					<Link
						href="/typing/race"
						className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
					>
						<ArrowLeft className="h-3.5 w-3.5" /> Races
					</Link>
					<div className="flex flex-wrap items-start justify-between gap-4">
						<div className="min-w-0">
							<h1 className="truncate text-2xl font-semibold tracking-tight">
								{race.name}
							</h1>
							<p className="mt-1 flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
								<span>Hosted by {race.host.displayName}</span>
								<span className="text-subtle">·</span>
								<span>{race.subMode} words</span>
								<span className="text-subtle">·</span>
								<span className="capitalize">{race.language}</span>
								{race.hasPunctuation && (
									<>
										<span className="text-subtle">·</span>punctuation
									</>
								)}
								{race.hasNumbers && (
									<>
										<span className="text-subtle">·</span>numbers
									</>
								)}
							</p>
						</div>
						<div className="flex items-center gap-1">
							<Button
								variant="ghost"
								size="icon"
								onClick={sound.toggle}
								aria-label={
									sound.enabled ? "Mute countdown" : "Unmute countdown"
								}
								aria-pressed={sound.enabled}
							>
								{sound.enabled ? (
									<Volume2 className="h-4 w-4" />
								) : (
									<VolumeX className="h-4 w-4" />
								)}
							</Button>
							<span className="flex items-center gap-2 rounded-full border px-3 py-1 text-sm">
								<span
									className={cn("h-2 w-2 rounded-full", statusDot[race.status])}
									aria-hidden
								/>
								<span data-testid="race-status">{statusText[race.status]}</span>
							</span>
						</div>
					</div>
				</header>

				{connection !== "connected" && (
					<p className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm text-muted-foreground">
						<WifiOff className="h-4 w-4" />
						{connection === "connecting"
							? "Connecting to the race server..."
							: "Connection lost — reconnecting..."}
					</p>
				)}
				{error && <p className="text-sm text-destructive">{error}</p>}

				{race.status === "WAITING" && !me && (
					<JoinPrompt
						race={race}
						onJoin={async () => {
							const ack = await join();
							if (!ack.ok)
								toast.error("Could not join", { description: ack.error });
						}}
					/>
				)}

				{race.status === "WAITING" && me && (
					<Lobby
						race={race}
						meId={meId}
						onStart={handleStart}
						onLeave={handleLeave}
						onCancel={handleCancel}
					/>
				)}

				{race.status === "CANCELLED" && (
					<div className="space-y-4 rounded-xl border p-6">
						<p>The host cancelled this race.</p>
						<Button asChild>
							<Link href="/typing/race">Find another race</Link>
						</Button>
					</div>
				)}

				{(race.status === "COUNTDOWN" || race.status === "RUNNING") && (
					<div className="space-y-6">
						<div className="flex flex-wrap items-end justify-between gap-4">
							{me ? (
								<LivePosition rows={rows} meId={meId} started={running} />
							) : (
								<p className="text-sm text-muted-foreground">
									You&apos;re watching this race.
								</p>
							)}
							{toEnd !== null && (
								<span
									className="font-mono text-2xl tabular-nums text-muted-foreground"
									title="Time left"
								>
									{Math.ceil(toEnd / 1000)}s
								</span>
							)}
						</div>

						<RaceTrack lanes={lanes} meId={meId} started={running} />

						{me && doneTyping ? (
							<div
								className="flex items-center justify-between gap-4 rounded-xl border border-primary/30 bg-primary/[0.05] px-5 py-4 animate-pop-in"
								data-testid="finish-banner"
								aria-live="polite"
							>
								<div className="flex items-center gap-3">
									<Flag className="h-5 w-5 text-primary" />
									<div>
										<p className="text-lg font-semibold">
											{myPlace === 1
												? "You finished 1st!"
												: myPlace
													? `You finished ${ordinal(myPlace)}`
													: "Finished"}
											{myPlace && (
												<span className="font-normal text-muted-foreground">
													{" "}
													of {race.participants.length}
												</span>
											)}
										</p>
										<p className="text-sm text-muted-foreground">
											{Math.round(me.wpm)} wpm — waiting for the others
										</p>
									</div>
								</div>
							</div>
						) : (
							<div className="relative">
								<TypingInput
									label="Typing race input"
									onChar={(char) => {
										if (keySound) {
											const expected =
												typing.words[typing.wordIndex]?.letters[
													typing.letterIndex
												]?.char;
											keyTick(expected === char);
										}
										type(char);
									}}
									onBackspace={backspace}
									disabled={!canType}
								>
									<TypingArea
										words={typing.words}
										currentWordIndex={typing.wordIndex}
										currentLetterIndex={typing.letterIndex}
									/>
								</TypingInput>
								<RaceCountdown
									msToStart={race.status === "COUNTDOWN" ? toStart : null}
									running={running}
									onTick={sound.tick}
									onGo={sound.go}
								/>
							</div>
						)}
					</div>
				)}

				{race.status === "FINISHED" && (
					<RaceFinish
						race={race}
						meId={meId}
						onRematch={handleRematch}
						rematching={rematching}
					/>
				)}
			</section>

			<aside className="lg:sticky lg:top-20 lg:self-start">
				<LiveChat
					messages={messages}
					meId={meId}
					canChat={!!me && connection === "connected"}
					onSend={sendMessage}
				/>
			</aside>
		</main>
	);
}

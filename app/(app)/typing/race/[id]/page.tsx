"use client";

import {
	ArrowLeft,
	Copy,
	Crown,
	Flag,
	Loader2,
	LogOut,
	Play,
	WifiOff,
	XCircle,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TypingArea, TypingInput } from "@/features/practice/components";
import {
	caretPosition,
	typedText,
} from "@/features/practice/engine/typing-engine";
import { useTypingSession } from "@/features/practice/hooks/use-typing-session";
import {
	formatAccuracy,
	LiveChat,
	RaceResults,
	RacerAvatar,
	RaceTrack,
} from "@/features/race/components";
import { useRace, useServerCountdown } from "@/features/race/hooks/use-race";
import type { RaceState } from "@/features/race/types";
import { del } from "@/lib/api-client";
import { useAuthStore } from "@/store";

const statusText: Record<RaceState["status"], string> = {
	WAITING: "Waiting for racers",
	COUNTDOWN: "Get ready",
	RUNNING: "Racing",
	FINISHED: "Finished",
	CANCELLED: "Cancelled",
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
		<Card>
			<CardHeader>
				<CardTitle className="text-lg">
					Racers ({race.participants.length})
				</CardTitle>
			</CardHeader>
			<CardContent className="space-y-4">
				<ul className="grid gap-2 sm:grid-cols-2">
					{race.participants.map((racer) => (
						<li
							key={racer.id}
							className="flex items-center gap-2 rounded-md border border-border p-2 text-sm"
						>
							<RacerAvatar racer={racer} />
							<span className="flex-1 truncate">
								{racer.displayName}
								{racer.id === meId && " (you)"}
							</span>
							{racer.id === race.host.id && (
								<Crown className="h-4 w-4 text-yellow-500" aria-label="host" />
							)}
							{!racer.connected && (
								<WifiOff
									className="h-4 w-4 text-muted-foreground"
									aria-label="offline"
								/>
							)}
						</li>
					))}
				</ul>
				<div className="flex flex-wrap items-center gap-2">
					{isHost && (
						<>
							<Button onClick={onStart} disabled={!enough}>
								<Play className="mr-2 h-4 w-4" /> Start race
							</Button>
							<Button variant="outline" onClick={onCancel}>
								<XCircle className="mr-2 h-4 w-4" /> Cancel race
							</Button>
						</>
					)}
					{isParticipant && !isHost && (
						<Button variant="outline" onClick={onLeave}>
							<LogOut className="mr-2 h-4 w-4" /> Leave
						</Button>
					)}
					<Button
						variant="ghost"
						onClick={() => {
							void navigator.clipboard
								.writeText(window.location.href)
								.then(() => toast.success("Race link copied"));
						}}
					>
						<Copy className="mr-2 h-4 w-4" /> Copy invite link
					</Button>
				</div>
				<p className="text-sm text-muted-foreground">
					{isHost
						? enough
							? "Everyone in? Start the race — a short countdown follows."
							: "Waiting for at least one more racer. Share the link!"
						: "Waiting for the host to start the race."}
				</p>
			</CardContent>
		</Card>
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
		void finish(typedText(typing)).then((ack) => {
			setSubmitting(false);
			if (!ack.ok) {
				toast.error("Your finish was not accepted", { description: ack.error });
			}
		});
	}, [race, typing, finish]);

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
			<main className="container mx-auto px-4 py-8">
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

	const myResult = race.results.find((r) => r.userId === meId);

	return (
		<main className="container mx-auto grid grid-cols-1 gap-8 px-4 py-8 lg:grid-cols-9">
			<section className="space-y-6 lg:col-span-6">
				<header className="flex flex-wrap items-start justify-between gap-4">
					<div>
						<Link
							href="/typing/race"
							className="mb-1 flex items-center gap-1 text-sm text-muted-foreground hover:underline"
						>
							<ArrowLeft className="h-3 w-3" /> Race Arena
						</Link>
						<h1 className="text-3xl font-bold text-primary">{race.name}</h1>
						<p className="text-sm text-muted-foreground">
							Hosted by {race.host.displayName} · {race.subMode} words ·{" "}
							<span className="capitalize">{race.language}</span>
							{race.hasPunctuation && " · punctuation"}
							{race.hasNumbers && " · numbers"}
						</p>
					</div>
					<span
						className="rounded-full bg-muted px-3 py-1 text-sm font-medium"
						data-testid="race-status"
					>
						{statusText[race.status]}
					</span>
				</header>

				{connection !== "connected" && (
					<p className="flex items-center gap-2 rounded-md bg-muted p-2 text-sm">
						<WifiOff className="h-4 w-4" />
						{connection === "connecting"
							? "Connecting to the race server..."
							: "Connection lost — reconnecting..."}
					</p>
				)}
				{error && <p className="text-sm text-destructive">{error}</p>}

				{race.status === "WAITING" && (
					<Lobby
						race={race}
						meId={meId}
						onStart={handleStart}
						onLeave={handleLeave}
						onCancel={handleCancel}
					/>
				)}

				{race.status === "CANCELLED" && (
					<Card>
						<CardContent className="space-y-4 pt-6">
							<p>The host cancelled this race.</p>
							<Button asChild>
								<Link href="/typing/race">Find another race</Link>
							</Button>
						</CardContent>
					</Card>
				)}

				{(race.status === "COUNTDOWN" || race.status === "RUNNING") && (
					<Card>
						<CardContent className="space-y-6 pt-6">
							<RaceTrack
								participants={race.participants}
								progress={progress}
								textLength={Array.from(race.text).length}
								meId={meId}
							/>
							<div className="flex items-center justify-between text-sm text-muted-foreground">
								<span>
									{!me && "You're watching this race."}
									{me && doneTyping && (
										<span className="flex items-center gap-2 font-medium text-success">
											<Flag className="h-4 w-4" />
											Finished
											{myResult &&
												` · ${Math.round(myResult.wpm)} wpm · ${formatAccuracy(myResult.accuracy)}`}
											{" — waiting for the others"}
										</span>
									)}
								</span>
								{toEnd !== null && (
									<span className="tabular-nums" title="Time left">
										{Math.ceil(toEnd / 1000)}s left
									</span>
								)}
							</div>
							<div className="relative">
								<TypingInput
									label="Typing race input"
									onChar={type}
									onBackspace={backspace}
									disabled={!canType}
								>
									<TypingArea
										words={typing.words}
										currentWordIndex={typing.wordIndex}
										currentLetterIndex={typing.letterIndex}
									/>
								</TypingInput>
								{race.status === "COUNTDOWN" && toStart !== null && (
									<div
										className="absolute inset-0 flex items-center justify-center rounded-md bg-background/80 text-7xl font-bold text-primary"
										aria-live="assertive"
										data-testid="countdown"
									>
										{Math.max(1, Math.ceil(toStart / 1000))}
									</div>
								)}
							</div>
						</CardContent>
					</Card>
				)}

				{race.status === "FINISHED" && (
					<Card>
						<CardHeader>
							<CardTitle>Results</CardTitle>
						</CardHeader>
						<CardContent className="space-y-4">
							<RaceResults results={race.results} meId={meId} />
							<Button asChild>
								<Link href="/typing/race">Back to the arena</Link>
							</Button>
						</CardContent>
					</Card>
				)}
			</section>

			<aside className="lg:col-span-3">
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

"use client";

import { Flag, Loader2, Maximize2, Play, WifiOff } from "lucide-react";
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
	LobbyInvite,
	RaceCountdown,
	RaceFinish,
	RacerAvatar,
	RaceScoring,
	RaceSetup,
	RaceTrack,
} from "@/features/race/components";
import { racerLabel } from "@/features/race/components/ghost-tag";
import { LobbySeats } from "@/features/race/components/lobby-seats";
import { focusPanel, LobbySteps } from "@/features/race/components/lobby-steps";
import { QuickLobby } from "@/features/race/components/quick-lobby";
import { RaceCockpit } from "@/features/race/components/race-cockpit";
import { LiveStandings, RaceStrip } from "@/features/race/components/race-hud";
import { RacePack } from "@/features/race/components/race-pack";
import { RaceSummary } from "@/features/race/components/race-summary";
import { useRace, useServerCountdown } from "@/features/race/hooks/use-race";
import { useRaceSound } from "@/features/race/lib/sound";
import {
	FULL_LANES,
	focusRows,
	MAX_RACERS,
	ordinal,
	standings,
} from "@/features/race/lib/standings";
import { describeRace } from "@/features/race/rules";
import type { RaceState } from "@/features/race/types";
import { StatusPage } from "@/features/shared/components/status-page";
import { keyTick } from "@/features/shared/lib/key-sound";
import { usePreferences } from "@/features/shared/store/preferences";
import { del, post } from "@/lib/api-client";
import { ensureRacer, useRacerId } from "@/lib/guest";
import { useAuthStore } from "@/store";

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
	const full = race.participants.length >= MAX_RACERS;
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
						Hosted by {race.host.displayName} · {describeRace(race)} ·{" "}
						{race.participants.length}/{MAX_RACERS} on the grid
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
				{full && (
					<p className="text-sm text-muted-foreground">
						This race is full ({MAX_RACERS} racers). You can watch it live.
					</p>
				)}
				<div className="flex flex-wrap gap-2">
					<Button
						size="lg"
						disabled={joining || full}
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

/**
 * Race links work without an account: visitors get a guest identity (an
 * anonymous session) before the room connects. Watching never joins.
 */
export default function RacePage() {
	const meId = useRacerId();
	const [failed, setFailed] = useState(false);
	useEffect(() => {
		if (meId) return;
		ensureRacer().catch(() => setFailed(true));
	}, [meId]);
	if (!meId) {
		return (
			<main className="container flex flex-grow items-center justify-center py-16">
				{failed ? (
					<p className="text-sm text-muted-foreground">
						Couldn't open the race. Check your connection and reload.
					</p>
				) : (
					<p className="flex items-center gap-2 text-sm text-muted-foreground">
						<Loader2 className="h-4 w-4 animate-spin" /> Opening the race…
					</p>
				)}
			</main>
		);
	}
	return <RaceRoom meId={meId} />;
}

function RaceRoom({ meId }: { meId: string }) {
	const { id: raceId } = useParams<{ id: string }>();
	const router = useRouter();
	const isGuest = useAuthStore((s) => !s.user && !!s.guest);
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
		deleteWord,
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

	// "Invite friends" from the races page opens on the invite panel.
	const invitePanel = useRef(false);
	const inLobby =
		race?.status === "WAITING" &&
		!!race.participants.some((p) => p.id === meId);
	useEffect(() => {
		if (invitePanel.current || searchParams.get("invite") !== "1" || !inLobby)
			return;
		invitePanel.current = true;
		requestAnimationFrame(() => focusPanel("race-invite"));
	}, [searchParams, inLobby]);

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
		// Time from the start (on the server's clock) to the last key, measured
		// here so the racer's network delay isn't added to it. The server only
		// accepts it within a small window below its own measurement.
		const elapsedMs = race.startTime
			? Math.round(
					typing.finishedAt + clockOffset - new Date(race.startTime).getTime(),
				)
			: undefined;
		void finish(typedText(typing), mistakes, elapsedMs).then((ack) => {
			setSubmitting(false);
			if (!ack.ok) {
				toast.error("Your finish was not accepted", { description: ack.error });
			}
		});
	}, [race, typing, finish, clockOffset]);

	const textLength = race ? Array.from(race.text).length : 0;
	// Your own car moves as you type, not when the server echoes it back:
	// your position and speed come from your keys, the others' from the server.
	const startLocal = race?.startTime
		? new Date(race.startTime).getTime() - clockOffset
		: null;
	const correctKeys = typing.keystrokes.filter((k) => k.correct).length;
	const lastKeyAt = typing.finishedAt ?? typing.keystrokes.at(-1)?.t ?? null;
	const myLive = useMemo(() => {
		if (!race || !meId || !me || position <= 0 || startLocal === null)
			return null;
		const minutes =
			Math.max(1000, (lastKeyAt ?? Date.now()) - startLocal) / 60_000;
		return {
			raceId: race.id,
			userId: meId,
			position,
			wpm: Math.round(correctKeys / 5 / minutes),
		};
	}, [race, meId, me, position, startLocal, lastKeyAt, correctKeys]);
	const liveProgress = useMemo(() => {
		if (!myLive) return progress;
		const echoed = meId ? progress[meId] : undefined;
		// The server can't be ahead of your own keys; a correction comes from it.
		if (echoed && echoed.position > myLive.position) return progress;
		return { ...progress, [myLive.userId]: myLive };
	}, [progress, myLive, meId]);
	const rows = useMemo(
		() => (race ? standings(race.participants, liveProgress, textLength) : []),
		[race, liveProgress, textLength],
	);
	// Small races: a lane each, in join order. Big ones: lanes for the top
	// five and the racers around you, plus a strip with the whole field.
	const bigRace = rows.length > FULL_LANES;
	const lanes = useMemo(
		() =>
			bigRace
				? focusRows(rows, meId)
				: (race?.participants ?? [])
						.map((p) => rows.find((r) => r.racer.id === p.id))
						.filter((r) => r !== undefined),
		[bigRace, race?.participants, rows, meId],
	);

	// The full-screen race view: on by default, the racer can leave it.
	const [cockpit, setCockpit] = useState(true);
	const inCockpit =
		cockpit &&
		!!me &&
		!doneTyping &&
		(race?.status === "COUNTDOWN" || race?.status === "RUNNING");
	const [banner, setBanner] = useState<{
		text: string;
		tone: "up" | "down";
		at: number;
	} | null>(null);

	// Rating news when results land while you're here (not on old races).
	const sawLive = useRef(false);
	const ratingTold = useRef<string | null>(null);
	useEffect(() => {
		if (!race) return;
		if (race.status !== "FINISHED") {
			sawLive.current = true;
			return;
		}
		if (!sawLive.current || ratingTold.current === race.id) return;
		const mine = race.results.find((r) => r.userId === meId);
		if (mine?.rating == null || mine.ratingChange == null) return;
		ratingTold.current = race.id;
		const change = mine.ratingChange;
		const sign = change > 0 ? "+" : change < 0 ? "−" : "±";
		toast(`Race rating ${mine.rating} (${sign}${Math.abs(change)})`, {
			description: mine.newPeak
				? "Your best rating yet."
				: mine.ratedRaces === 5
					? "You're placed on the rating board."
					: mine.ratedRaces != null && mine.ratedRaces < 5
						? `${5 - mine.ratedRaces} more rated races to place on the board.`
						: undefined,
			action: {
				label: "Board",
				onClick: () => router.push("/leaderboard?board=races"),
			},
			duration: 6000,
		});
	}, [race, meId, router]);

	// Overtakes: tell racers when they gain or lose a place.
	const myRank = rows.find((r) => r.racer.id === meId)?.rank;
	const lastRank = useRef<number | undefined>(undefined);
	const lastToast = useRef(0);
	useEffect(() => {
		const previous = lastRank.current;
		lastRank.current = myRank;
		if (!running || previous === undefined || myRank === undefined) return;
		if (myRank === previous || Date.now() - lastToast.current < 1200) return;
		lastToast.current = Date.now();
		if (inCockpit) {
			const other =
				myRank < previous
					? rows[myRank] && racerLabel(rows[myRank].racer)
					: rows[myRank - 2] && racerLabel(rows[myRank - 2].racer);
			setBanner({
				text:
					myRank < previous
						? `Up to P${myRank}${other ? ` · passed ${other}` : ""}`
						: `Down to P${myRank}${other ? ` · ${other} got past` : ""}`,
				tone: myRank < previous ? "up" : "down",
				at: Date.now(),
			});
		} else if (myRank < previous) {
			const passed = rows[myRank] && racerLabel(rows[myRank].racer);
			toast.success(`Up to P${myRank}`, {
				description: passed ? `You passed ${passed}` : undefined,
				duration: 1500,
			});
		} else {
			const by = rows[myRank - 2] && racerLabel(rows[myRank - 2].racer);
			toast(`Down to P${myRank}`, {
				description: by ? `${by} got past you` : undefined,
				duration: 1500,
			});
		}
	}, [myRank, running, rows, inCockpit]);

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
		const gone = error === "Race not found";
		if (error || connection === "error") {
			return (
				<StatusPage
					code={gone ? "Race not found" : "Race unavailable"}
					title={gone ? "This race is gone" : "Couldn't connect to this race"}
					actions={[
						{ label: "Find a race", href: "/typing/race", primary: true },
						{ label: "Take a typing test", href: "/typing/practice" },
					]}
				>
					{gone
						? "The link is wrong, or the race was cancelled or cleaned up after it ended."
						: (error ??
							"The race server isn't answering. Check your connection and reload.")}
				</StatusPage>
			);
		}
		return (
			<main className="container py-10">
				<p className="flex items-center gap-2 text-muted-foreground">
					<Loader2 className="h-4 w-4 animate-spin" /> Loading race...
				</p>
			</main>
		);
	}

	// Current names in this race, so chat shows one name per racer.
	const racerNames = Object.fromEntries(
		race.participants.map((p) => [p.id, p.displayName]),
	);
	const myPlace = me?.place ?? null;
	const mistakes = typing.keystrokes.filter((k) => !k.correct).length;
	const typingBlock = (size: "md" | "xl") => (
		<>
			<TypingInput
				label="Typing race input"
				onChar={(char, code, at) => {
					if (keySound) {
						const expected =
							typing.words[typing.wordIndex]?.letters[typing.letterIndex]?.char;
						keyTick(expected === char);
					}
					type(char, code, at);
				}}
				onBackspace={backspace}
				onDeleteWord={deleteWord}
				disabled={!canType}
			>
				<TypingArea
					size={size}
					language={race.language}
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
				firstWord={words[0]}
				racing={!!me}
			/>
		</>
	);
	const racingNow = race.status === "COUNTDOWN" || race.status === "RUNNING";
	const stillRacing = race.participants.filter(
		(p) => !p.finished && p.id !== meId,
	).length;
	const typed = typing.keystrokes.length;
	const liveAccuracy = typed
		? (typing.keystrokes.filter((k) => k.correct).length / typed) * 100
		: null;

	return (
		<main className="container flex-grow py-6 md:py-8">
			<div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[17rem_minmax(0,1fr)] xl:grid-cols-[17rem_minmax(0,1fr)_19rem]">
				<aside className="order-2 space-y-4 lg:order-none lg:sticky lg:top-20 lg:self-start">
					<RaceSummary race={race} meId={meId} sound={sound} />
					{connection !== "connected" && (
						<p className="flex items-center gap-2 rounded-xl border px-3 py-2 text-sm text-muted-foreground">
							<WifiOff className="h-4 w-4" />
							{connection === "connecting"
								? "Connecting to the race server..."
								: "Connection lost — reconnecting..."}
						</p>
					)}
				</aside>

				<div className="order-1 min-w-0 space-y-5 lg:order-none">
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

					{race.status === "WAITING" && me && race.quick && (
						<QuickLobby
							race={race}
							meId={meId}
							clockOffset={clockOffset}
							onStart={handleStart}
						/>
					)}

					{race.status === "WAITING" && me && !race.quick && (
						<LobbySteps race={race} meId={meId} onStart={handleStart} />
					)}

					{race.status === "WAITING" && !race.quick && (
						<LobbySeats
							race={race}
							meId={meId}
							onLeave={handleLeave}
							onCancel={handleCancel}
						/>
					)}

					{race.status === "WAITING" && me && !race.quick && (
						<div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
							<RaceSetup race={race} editable={race.host.id === meId} />
							<LobbyInvite race={race} />
						</div>
					)}

					{racingNow && inCockpit && (
						<button
							type="button"
							onClick={() => setCockpit(true)}
							className="w-full rounded-2xl border border-dashed p-6 text-sm text-muted-foreground"
						>
							Racing in full screen
						</button>
					)}

					{racingNow && !inCockpit && (
						<>
							<section
								aria-label="Track"
								className="rounded-2xl border bg-card p-4"
							>
								{bigRace && (
									<RacePack rows={rows} meId={meId} className="mb-3" />
								)}
								<RaceTrack lanes={lanes} meId={meId} started={running} />
							</section>
							{me && doneTyping ? (
								<div
									className="flex items-center gap-3 rounded-2xl border border-primary/30 bg-primary/[0.05] px-5 py-4 animate-pop-in"
									data-testid="finish-banner"
									aria-live="polite"
								>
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
										<p className="text-sm text-muted-foreground tabular-nums">
											{Math.round(myLive?.wpm ?? me.wpm)} wpm
											{liveAccuracy !== null &&
												` · ${liveAccuracy.toFixed(1)}% accuracy`}
											{" · "}
											{stillRacing > 0
												? `waiting for ${stillRacing} ${stillRacing === 1 ? "racer" : "racers"}. The winner is decided when everyone is in.`
												: "everyone is in, results are coming."}
										</p>
									</div>
								</div>
							) : me ? (
								<section
									aria-label="Race text"
									className="relative rounded-2xl border bg-card"
								>
									<div className="flex justify-end px-4 pt-4">
										<button
											type="button"
											onClick={() => setCockpit(true)}
											className="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs text-muted-foreground hover:bg-accent hover:text-foreground"
										>
											<Maximize2 className="h-3.5 w-3.5" /> Full screen
										</button>
									</div>
									<div className="flex min-h-[13rem] items-center px-6 pb-6 pt-2 md:px-10 md:pb-8">
										<div className="w-full">{typingBlock("md")}</div>
									</div>
									<RaceStrip
										rows={rows}
										meId={meId}
										accuracy={liveAccuracy}
										msLeft={toEnd}
										started={running}
									/>
								</section>
							) : (
								<p className="rounded-2xl border border-dashed p-5 text-sm text-muted-foreground">
									You&apos;re watching this race. Standings update live
									{toEnd !== null && running
										? `, ${Math.ceil(toEnd / 1000)}s left.`
										: "."}
								</p>
							)}
						</>
					)}

					{race.status === "FINISHED" && isGuest && (
						<section
							aria-label="Keep your results"
							className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-primary/[0.05] px-5 py-4"
						>
							<p className="text-sm">
								<span className="font-medium">You raced as a guest.</span>{" "}
								<span className="text-muted-foreground">
									Create a free account to keep your results, track wins and
									climb the leaderboard. No account is ever needed to race.
								</span>
							</p>
							<Button asChild size="sm">
								<Link href={`/signup?callbackURL=/typing/race/${raceId}`}>
									Create account
								</Link>
							</Button>
						</section>
					)}

					{race.status === "FINISHED" && (
						<RaceFinish
							race={race}
							meId={meId}
							onRematch={handleRematch}
							rematching={rematching}
						/>
					)}

					{race.status === "CANCELLED" && (
						<div className="space-y-4 rounded-2xl border bg-card p-6">
							<p>The host cancelled this race.</p>
							<Button asChild>
								<Link href="/typing/race">Find another race</Link>
							</Button>
						</div>
					)}
				</div>

				<aside className="order-3 space-y-4 lg:order-none lg:col-start-2 xl:col-start-auto xl:sticky xl:top-20 xl:self-start">
					{racingNow && (
						<LiveStandings rows={rows} meId={meId} started={running} />
					)}
					{race.status === "FINISHED" && (
						<RaceScoring
							results={race.results}
							meId={meId}
							rule={race.winRule}
							minAccuracy={race.minAccuracy}
						/>
					)}
					<LiveChat
						messages={messages}
						meId={meId}
						names={racerNames}
						canChat={!!me && connection === "connected"}
						onSend={sendMessage}
					/>
				</aside>
			</div>
			{inCockpit && (
				<RaceCockpit
					race={race}
					rows={rows}
					lanes={lanes}
					meId={meId}
					started={running}
					msLeft={toEnd}
					accuracy={liveAccuracy}
					mistakes={mistakes}
					banner={banner}
					sound={sound}
					onExit={() => setCockpit(false)}
					chat={
						<LiveChat
							messages={messages}
							meId={meId}
							names={racerNames}
							canChat={connection === "connected"}
							onSend={sendMessage}
						/>
					}
				>
					{typingBlock("xl")}
				</RaceCockpit>
			)}
		</main>
	);
}

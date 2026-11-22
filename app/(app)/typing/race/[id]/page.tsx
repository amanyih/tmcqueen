"use client";

import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TypingArea, TypingInput } from "@/features/practice/components";
import { useTypingSession } from "@/features/practice/hooks/use-typing-session";
import { LiveChat } from "@/features/race/components";
import { analyzer } from "@/lib/analyzer";
import { get, post } from "@/lib/api-client";

type Race = {
	id: string;
	name: string;
	text: string;
	status: "WAITING" | "COUNTDOWN" | "RUNNING" | "FINISHED" | "CANCELLED";
	subMode: number;
	language: string;
	participants: string[];
	startTime: string;
	RaceResult?: {
		id: string;
		userId: string;
		rank: number;
		completionTime: number | null;
		isWinner: boolean;
	}[];
};

export default function RacePage() {
	const params = useParams<{ id: string }>();
	const raceId = params.id;
	const [race, setRace] = useState<Race | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [joined, setJoined] = useState(false);
	const [finished, setFinished] = useState(false);

	const loadRace = useCallback(async () => {
		try {
			setRace(await get<Race>(`/race/${raceId}`));
		} catch (err) {
			setError(err instanceof Error ? err.message : "Could not load race.");
		}
	}, [raceId]);

	useEffect(() => {
		void loadRace();
	}, [loadRace]);

	const raceWords = useMemo(
		() => race?.text.split(/\s+/).filter(Boolean) || [],
		[race?.text],
	);

	const { state, type, backspace } = useTypingSession({
		resetKey: race?.text ?? "",
		loadText: () => raceWords,
	});

	const finish = useCallback(async () => {
		if (!race || finished || state.startedAt === null) {
			return;
		}

		setFinished(true);
		const durationMs = Math.max(
			(state.finishedAt ?? Date.now()) - state.startedAt,
			1,
		);
		const analysis = analyzer(
			state.words,
			durationMs,
			"race",
			state.keystrokes,
		);
		// TODO(phase 4): server-side scoring. hudson currently requires the
		// reference text verbatim, so send it rather than typedText(state).
		const typedText = raceWords.join(" ");

		try {
			await post(`/race/${race.id}/finish`, {
				typedText,
				wordsTyped: raceWords.length,
				completionTime: durationMs,
				accuracy: analysis.accuracy,
			});
			await loadRace();
		} catch (err) {
			setError(err instanceof Error ? err.message : "Could not finish race.");
			setFinished(false);
		}
	}, [finished, loadRace, race, raceWords, state]);

	useEffect(() => {
		if (state.finishedAt !== null) void finish();
	}, [state.finishedAt, finish]);

	if (!race) {
		return (
			<main className="container mx-auto py-8 px-4">
				<p className="text-muted-foreground">{error || "Loading race..."}</p>
			</main>
		);
	}

	return (
		<main>
			<div className="container mx-auto grid grid-cols-1 lg:grid-cols-9 gap-8 py-8 px-4 focus:outline-none">
				<section className="col-span-7 space-y-6">
					<Card>
						<CardHeader className="flex flex-row items-center justify-between">
							<CardTitle>{race.name}</CardTitle>
							<div className="flex gap-2">
								<Button
									variant="outline"
									disabled={joined || race.status !== "WAITING"}
									onClick={async () => {
										await post(`/race/${race.id}/join`, {});
										setJoined(true);
										await loadRace();
									}}
								>
									{joined ? "Joined" : "Join"}
								</Button>
								<Button
									disabled={race.status !== "WAITING"}
									onClick={async () => {
										await post(`/race/${race.id}/start`, {});
										await loadRace();
									}}
								>
									Start
								</Button>
							</div>
						</CardHeader>
						<CardContent className="space-y-2 text-sm text-muted-foreground">
							<p>{race.participants.length} participant(s)</p>
							<p>{race.status}</p>
							{error && <p className="text-destructive">{error}</p>}
						</CardContent>
					</Card>
					<TypingInput
						label="Typing race input"
						onChar={type}
						onBackspace={backspace}
						disabled={finished}
					>
						<TypingArea
							words={state.words}
							currentWordIndex={state.wordIndex}
							currentLetterIndex={state.letterIndex}
						/>
					</TypingInput>
				</section>
				<LiveChat raceId={race.id} />
			</div>
		</main>
	);
}

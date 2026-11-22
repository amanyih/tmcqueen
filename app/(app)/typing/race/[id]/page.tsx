"use client";

import { useParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { TypingArea } from "@/features/practice/components";
import { LiveChat } from "@/features/race/components";
import { useKeyPress } from "@/hooks";
import { analyzer } from "@/lib/analyzer";
import { get, post } from "@/lib/api-client";
import { usePracticeStore } from "@/store";
import type { WordType } from "@/types";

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
	const { setCurrentWordIndex } = usePracticeStore();
	const [race, setRace] = useState<Race | null>(null);
	const [error, setError] = useState<string | null>(null);
	const [joined, setJoined] = useState(false);
	const [finished, setFinished] = useState(false);
	const startTimeRef = useRef<number | null>(null);
	const inputRef = useRef<HTMLTextAreaElement | null>(null);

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

	useEffect(() => {
		inputRef.current?.focus();
	}, []);

	const raceWords = useMemo(
		() => race?.text.split(/\s+/).filter(Boolean) || [],
		[race?.text],
	);

	const finish = useCallback(
		async (completedWords: WordType[]) => {
			if (!race || finished) {
				return;
			}

			setFinished(true);
			const durationMs =
				startTimeRef.current === null
					? Math.max(Date.now() - new Date(race.startTime).getTime(), 1)
					: Math.max(Date.now() - startTimeRef.current, 1);
			const analysis = analyzer(completedWords, durationMs, "race");
			const typedText = completedWords
				.map((word) => word.letters.map((letter) => letter.char).join(""))
				.join("");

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
		},
		[finished, loadRace, race, raceWords],
	);

	const { handleKeyPress, words, currentWordIndex, currentLetterIndex } =
		useKeyPress({
			setWordIndex: setCurrentWordIndex,
			wordRequest: {
				count: race?.subMode || 25,
				language: race?.language || "english",
				numbers: false,
				punctuation: false,
			},
			initialText: raceWords,
			onComplete: finish,
		});

	if (!race) {
		return (
			<main className="container mx-auto py-8 px-4">
				<p className="text-muted-foreground">{error || "Loading race..."}</p>
			</main>
		);
	}

	return (
		<main>
			<textarea
				ref={inputRef}
				aria-label="Typing race input"
				readOnly
				value=""
				className="sr-only"
				onKeyDown={(event) => {
					if (startTimeRef.current === null && event.key.length === 1) {
						startTimeRef.current = Date.now();
					}
					handleKeyPress(event);
				}}
			/>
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
					<TypingArea
						words={words}
						currentWordIndex={currentWordIndex}
						currentLetterIndex={currentLetterIndex}
					/>
				</section>
				<LiveChat raceId={race.id} />
			</div>
		</main>
	);
}

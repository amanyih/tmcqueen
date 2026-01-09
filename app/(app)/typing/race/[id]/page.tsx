"use client";

import { useState } from "react";
import {
	LiveChat,
	RaceLobby,
	RaceTypingArea as RaceTypingComponent,
} from "@/features/race/components";
import { Modal } from "@/features/shared/components";
import { useKeyPress } from "@/hooks";
import { usePracticeStore } from "@/store";
import type { WordsRequest } from "@/types";

const RacePage = () => {
	const { setCurrentWordIndex } = usePracticeStore();
	const [raceStarted, _setRaceStarted] = useState(true);

	const [participants] = useState([
		"Amanuel Yihune",
		"Shad Mirza",
		"John Doe",
		"Jane Doe",
	]);

	// TODO: Fetch race configuration from server based on race ID
	const [wordRequest, _setWordRequest] = useState<WordsRequest>({
		count: 30,
		language: "english",
		numbers: false,
		punctuation: false,
	});

	const { words, currentWordIndex, currentLetterIndex } = useKeyPress({
		setWordIndex: setCurrentWordIndex,
		wordRequest,
	});

	return (
		<div className="container mx-auto grid grid-cols-1 lg:grid-cols-9 gap-8 py-8 px-4">
			<div className="col-span-7">
				{!raceStarted ? (
					<RaceLobby />
				) : (
					<RaceTypingComponent
						words={words}
						currentWordIndex={currentWordIndex}
						currentLetterIndex={currentLetterIndex}
						raceTitle={"Piston Cup"}
						userRank={1}
						totalParticipants={participants.length}
					/>
				)}
			</div>

			<LiveChat />
			<Modal></Modal>
		</div>
	);
};

export default RacePage;

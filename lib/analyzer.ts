import type { AnalysisType, WordType } from "@/types";

export function analyzer(
	words: WordType[],
	durationMs: number,
	testType = "time",
): AnalysisType {
	let correctCharacters = 0;

	const filteredWords = removeWhiteSpace(words);

	const totalWords = filteredWords.length;
	let totalCharacters = 0;
	let correctWords = 0;
	let incorrectWords = 0;

	words.forEach((element) => {
		totalCharacters += element.letters.length;
	});

	filteredWords.forEach((word) => {
		const isCorrect = word.letters.every(
			(letter) => letter.status === "correct",
		);

		if (isCorrect) {
			correctWords++;
		} else if (word.letters.some((letter) => letter.status !== "pending")) {
			incorrectWords++;
		}

		word.letters.forEach((letter) => {
			if (letter.status === "correct") {
				correctCharacters++;
			}
		});
	});

	const minutes = Math.max(durationMs, 1) / 1000 / 60;
	const attemptedCharacters = words.reduce((total, word) => {
		return (
			total +
			word.letters.filter((letter) => letter.status !== "pending").length
		);
	}, 0);
	const rawWpm = attemptedCharacters / 5 / minutes;
	const wpm = correctCharacters / 5 / minutes;
	const accuracy =
		attemptedCharacters === 0
			? 0
			: (correctCharacters / attemptedCharacters) * 100;
	const consistency = 0; //TODO: implement consistency

	const incorrectCharacters = Math.max(
		attemptedCharacters - correctCharacters,
		0,
	);

	return {
		testType,
		timeTaken: durationMs,
		wpm: Number(wpm.toFixed(2)),
		rawWpm: Number(rawWpm.toFixed(2)),
		accuracy: Number(accuracy.toFixed(2)),
		consistency,
		correctCharacters,
		incorrectCharacters,
		correctWords,
		incorrectWords,
		totalWords,
		totalCharacters,
	};
}

function removeWhiteSpace(words: WordType[]): WordType[] {
	return words.filter((word) => {
		return !(word.letters.length === 1 && word.letters[0].char === " ");
	});
}

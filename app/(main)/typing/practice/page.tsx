"use client";
import { useQueryState } from "nuqs";
import { useCallback, useEffect, useState } from "react";
import {
	ControlPanel,
	Result,
	TypingArea,
} from "@/features/practice/components";
import { practiceSearchParams } from "@/features/practice/search-params";
import { useKeyPress } from "@/hooks";
import { analyzer } from "@/lib/analyzer";
import { usePracticeStore, useUIStore } from "@/store";
import type { WordsRequest } from "@/types";

export default function Practice() {
	const [mode] = useQueryState("mode", practiceSearchParams.mode);
	const [subMode] = useQueryState("subMode", practiceSearchParams.subMode);
	const [language] = useQueryState("language", practiceSearchParams.language);
	const [punctuation] = useQueryState(
		"punctuation",
		practiceSearchParams.punctuation,
	);
	const [numbers] = useQueryState("numbers", practiceSearchParams.numbers);

	const {
		setCurrentWordIndex,
		setReset,
		countdown,
		restart,
		setCountdown, // Need to expose this from store
	} = usePracticeStore();

	const [wordRequest, setWordRequest] = useState<WordsRequest>({
		count: subMode,
		language: language,
		numbers: numbers,
		punctuation,
	});

	const {
		handleKeyPress,
		handleRestart,
		words,
		currentWordIndex,
		currentLetterIndex,
	} = useKeyPress({
		setWordIndex: setCurrentWordIndex,
		wordRequest,
	});

	const { openModal } = useUIStore();

	const finish = useCallback(() => {
		const analysisResult = analyzer(words.slice(0, currentWordIndex), subMode);
		openModal("Result", <Result analysisResult={analysisResult} />);
		restart();
	}, [openModal, subMode, restart, words, currentWordIndex]);

	useEffect(() => {
		setReset(handleRestart);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [handleRestart, setReset]);

	useEffect(() => {
		if (countdown === 0) {
			finish();
		}
	}, [countdown, finish]);

	// Sync subMode (time) with countdown
	useEffect(() => {
		if (mode === "time") {
			setCountdown(subMode);
		}
	}, [subMode, mode, setCountdown]);

	useEffect(() => {
		setWordRequest({
			count: subMode,
			language: language,
			numbers: numbers,
			punctuation,
		});
		// Also restart when config changes
		restart();
	}, [subMode, language, numbers, punctuation, restart]);

	return (
		<main
			className="px-8 flex flex-col gap-4 py-8 flex-grow focus:outline-none items-center"
			onKeyDown={handleKeyPress}
		>
			<ControlPanel />
			<TypingArea
				words={words}
				currentWordIndex={currentWordIndex}
				currentLetterIndex={currentLetterIndex}
			/>
		</main>
	);
}

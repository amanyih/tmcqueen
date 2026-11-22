"use client";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import {
	ControlPanel,
	Result,
	TypingArea,
} from "@/features/practice/components";
import { useKeyPress } from "@/hooks";
import { usePracticeParam } from "@/hooks/use-practice-params";
import { analyzer } from "@/lib/analyzer";
import { post } from "@/lib/api-client";
import { usePracticeStore, useUIStore } from "@/store";
import type { WordsRequest } from "@/types";

function PracticeContent() {
	const [mode] = usePracticeParam("mode");
	const [subMode] = usePracticeParam("subMode");
	const [language] = usePracticeParam("language");
	const [punctuation] = usePracticeParam("punctuation");
	const [numbers] = usePracticeParam("numbers");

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
	const startTimeRef = useRef<number | null>(null);
	const completedRef = useRef(false);
	const finishRef = useRef<() => void>(() => {});
	const inputRef = useRef<HTMLTextAreaElement | null>(null);

	const { openModal } = useUIStore();

	const {
		handleKeyPress,
		handleRestart,
		words,
		currentWordIndex,
		currentLetterIndex,
	} = useKeyPress({
		setWordIndex: setCurrentWordIndex,
		wordRequest,
		onComplete: mode === "words" ? () => finishRef.current() : undefined,
	});

	const finish = useCallback(() => {
		if (completedRef.current) {
			return;
		}

		completedRef.current = true;
		const durationMs =
			startTimeRef.current === null
				? subMode * 1000
				: Math.max(Date.now() - startTimeRef.current, 1);
		const completedWords =
			mode === "time" ? words : words.slice(0, currentWordIndex + 1);
		const analysisResult = analyzer(completedWords, durationMs, mode);

		void post("/result", {
			attemptId: crypto.randomUUID(),
			wpm: analysisResult.wpm,
			rawWpm: analysisResult.rawWpm,
			accuracy: analysisResult.accuracy,
			charactersTotal: analysisResult.totalCharacters,
			mode: mode === "time" ? "TIME" : "WORDS",
			submode: subMode,
			punctuation,
			numbers,
			testLanguage: language,
			keySpacing: [],
			keyDuration: [],
			duration: durationMs,
		}).catch(() => undefined);

		openModal("Result", <Result analysisResult={analysisResult} />);
		restart(subMode);
	}, [
		currentWordIndex,
		language,
		mode,
		numbers,
		openModal,
		punctuation,
		restart,
		subMode,
		words,
	]);

	finishRef.current = finish;

	// handleRestart is recreated every render; register a stable wrapper once
	// so updating the store doesn't re-render us into an infinite loop.
	const handleRestartRef = useRef(handleRestart);
	handleRestartRef.current = handleRestart;
	useEffect(() => {
		setReset(() => handleRestartRef.current());
	}, [setReset]);

	useEffect(() => {
		inputRef.current?.focus();
	}, []);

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
		startTimeRef.current = null;
		completedRef.current = false;
		restart();
	}, [subMode, language, numbers, punctuation, restart]);

	return (
		<main className="px-8 py-8 flex-grow">
			<textarea
				ref={inputRef}
				aria-label="Typing practice input"
				readOnly
				value=""
				className="sr-only"
				onKeyDown={(event) => {
					if (
						startTimeRef.current === null &&
						(event.key.length === 1 || event.key === "Backspace")
					) {
						startTimeRef.current = Date.now();
					}

					handleKeyPress(event);
				}}
			/>
			<div className="flex flex-col gap-4 focus:outline-none items-center">
				<ControlPanel />
				<TypingArea
					words={words}
					currentWordIndex={currentWordIndex}
					currentLetterIndex={currentLetterIndex}
				/>
			</div>
		</main>
	);
}

export default function Practice() {
	return (
		<Suspense fallback={<div>Loading options...</div>}>
			<PracticeContent />
		</Suspense>
	);
}

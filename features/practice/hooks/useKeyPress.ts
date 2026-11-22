import { useCallback, useEffect, useState } from "react";
import { parseText } from "@/lib/utils";
import { getWords } from "@/lib/word-reader";
import { usePracticeStore, useUIStore } from "@/store";
import type { WordsRequest, WordType } from "@/types";

type useKeyPressProps = {
	setWordIndex: (index: number) => void;
	wordRequest: WordsRequest;
	onComplete?: (completedWords: WordType[]) => void;
	initialText?: string[];
};

export const useKeyPress = ({
	setWordIndex,
	wordRequest,
	onComplete,
	initialText,
}: useKeyPressProps) => {
	const [words, setWords] = useState<WordType[]>([]);
	const [currentWordIndex, setCurrentWordIndex] = useState<number>(0);
	const [currentLetterIndex, setCurrentLetterIndex] = useState<number>(0);
	const [completed, setCompleted] = useState(false);

	const { startTyping, isTyping } = usePracticeStore();
	const { modal } = useUIStore();

	const fetchWords = useCallback(async () => {
		const text = initialText || (await getWords(wordRequest));

		setWords(parseText(text));
		setCurrentWordIndex(0);
		setCurrentLetterIndex(0);
		setCompleted(false);
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [initialText, wordRequest]);

	useEffect(() => {
		fetchWords();
	}, [fetchWords]);

	const handleKeyPress = (event: React.KeyboardEvent<HTMLElement>) => {
		const key = event.key;
		const target = event.target as HTMLElement | null;
		const interactiveTarget = target?.closest(
			"input, textarea, select, button",
		);
		const isTypingCaptureTarget = target
			?.getAttribute("aria-label")
			?.toLowerCase()
			.includes("typing");

		if (
			event.nativeEvent.isComposing ||
			completed ||
			(interactiveTarget && !isTypingCaptureTarget) ||
			(key.length > 1 && key !== "Backspace")
		) {
			return;
		}

		if (modal.isOpen) {
			return;
		}

		const wordsCopy = [...words];
		const currentWord = wordsCopy[currentWordIndex];
		if (!currentWord) {
			return;
		}

		const currentLetter = currentWord.letters[currentLetterIndex];
		if (!currentLetter) {
			return;
		}

		if (key === "Backspace") {
			currentLetter.status = "pending";
			if (currentLetterIndex === 0) {
				if (currentWordIndex === 0) {
					setWords(wordsCopy);
					return;
				}
				const previousLetter =
					wordsCopy[currentWordIndex - 1].letters[
						wordsCopy[currentWordIndex - 1].letters.length - 1
					];
				previousLetter.status = "pending";
				setCurrentWordIndex(currentWordIndex - 1);
				setCurrentLetterIndex(
					wordsCopy[currentWordIndex - 1].letters.length - 1,
				);
			} else {
				const previousLetter =
					wordsCopy[currentWordIndex].letters[currentLetterIndex - 1];
				previousLetter.status = "pending";
				setCurrentLetterIndex(currentLetterIndex - 1);
			}
			setWords(wordsCopy);
			setWordIndex(
				Math.max(currentWordIndex - (currentLetterIndex === 0 ? 1 : 0), 0),
			);

			return;
		}

		if (!isTyping) {
			startTyping();
		}

		currentLetter.status = currentLetter.char === key ? "correct" : "incorrect";
		const isLastLetter = currentLetterIndex + 1 === currentWord.letters.length;
		const nextWordIndex = isLastLetter
			? currentWordIndex + 1
			: currentWordIndex;
		const nextLetterIndex = isLastLetter ? 0 : currentLetterIndex + 1;

		if (nextWordIndex >= wordsCopy.length) {
			setCompleted(true);
			onComplete?.(wordsCopy);
		} else {
			setCurrentWordIndex(nextWordIndex);
			setCurrentLetterIndex(nextLetterIndex);
		}

		setWords(wordsCopy);
		setWordIndex(nextWordIndex);
	};

	const handleRestart = () => {
		setCurrentWordIndex(0);
		setCurrentLetterIndex(0);
		setCompleted(false);
		fetchWords();
	};

	return {
		handleKeyPress,
		handleRestart,
		words,
		currentWordIndex,
		currentLetterIndex,
	};
};

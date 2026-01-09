"use client";
import { useCallback, useEffect, useState } from "react";
import {
  TypingArea,
  Result,
  ControlPanel,
} from "@/features/practice/components";
import { useKeyPress } from "@/hooks";
import { analyzer } from "@/lib/analyzer";
import { usePracticeStore, useUIStore } from "@/store";
import type { WordsRequest } from "@/types";

export default function Practice() {
  const {
    setCurrentWordIndex,
    setReset,
    countdown,
    subMode,
    restart,
    language,
    numbers,
    punctuation,
  } = usePracticeStore();

  const [wordRequest, setWordRequest] = useState<WordsRequest>({
    count: subMode as number,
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

  useEffect(() => {
    setWordRequest({
      count: subMode as number,
      language: language,
      numbers: numbers,
      punctuation,
    });
  }, [subMode, language, numbers, punctuation]);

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

"use client";
import { useQueryState } from "nuqs";
import { useEffect } from "react";
import { practiceSearchParams } from "@/features/practice/search-params";
import { usePracticeStore } from "@/store";

export function TimeCountDown() {
	const [mode] = useQueryState("mode", practiceSearchParams.mode);
	const [subMode] = useQueryState("subMode", practiceSearchParams.subMode);

	const {
		isTyping,
		currentWordIndex,
		decrementCountdown,
		setCountdown,
		countdown: countdownState,
	} = usePracticeStore();

	useEffect(() => {
		if (isTyping && mode === "time") {
			const interval = setInterval(() => {
				decrementCountdown();
			}, 1000);
			return () => clearInterval(interval);
		}
	}, [isTyping, mode, decrementCountdown]);

	useEffect(() => {
		if (isTyping && mode === "text") {
			// Logic for word count mode
			// If correct logic is: subMode - currentWordIndex
			// But the original code had: index = currentWordIndex - Math.floor(currentWordIndex / 2);
			// Probably accounting for something specific? Or maybe just currentWordIndex is enough if simple mode.
			// Replicating original logic:
			const index = currentWordIndex - Math.floor(currentWordIndex / 2);
			setCountdown(subMode - index);
		}
	}, [isTyping, mode, currentWordIndex, subMode, setCountdown]);

	// Initial sync handled by page.tsx, but good to ensure display
	// If not typing, we should display the configured time/words?
	// The store 'countdown' is used for display.

	return (
		<div className="flex items-center justify-center  rounded-lg  p-4 w-32 h-16">
			<span className="text-3xl font-bold text-foreground">
				{countdownState}
			</span>
		</div>
	);
}

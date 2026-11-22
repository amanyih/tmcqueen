"use client";

import { useLayoutEffect, useRef, useState } from "react";
import type { WordType } from "@/types";
import { TypingWord } from "./TypingWords";

type TypingAreaProps = {
	words: WordType[];
	currentWordIndex: number;
	currentLetterIndex: number;
	/** Visible lines; the caret's line is kept second from the top. */
	lines?: number;
};

/** Renders the words in a fixed-height window that scrolls with the caret. */
export function TypingArea({
	words,
	currentWordIndex,
	currentLetterIndex,
	lines = 3,
}: TypingAreaProps) {
	const textRef = useRef<HTMLDivElement>(null);
	const [offset, setOffset] = useState(0);
	const [lineHeight, setLineHeight] = useState<number | null>(null);

	// biome-ignore lint/correctness/useExhaustiveDependencies: re-measure when words are appended (layout can shift)
	useLayoutEffect(() => {
		const container = textRef.current;
		const active = container?.querySelector<HTMLElement>(
			`[data-word="${currentWordIndex}"]`,
		);
		if (!container || !active) {
			setOffset(0);
			return;
		}
		const height = active.offsetHeight;
		setLineHeight(height);
		setOffset(Math.max(0, active.offsetTop - height));
	}, [currentWordIndex, words.length]);

	return (
		<div
			className="relative w-full max-w-5xl overflow-hidden"
			style={{ height: lineHeight ? lineHeight * lines : undefined }}
		>
			<div
				ref={textRef}
				className="relative font-mono text-xl md:text-3xl tracking-wide text-foreground select-none transition-transform duration-150"
				style={{ transform: `translateY(-${offset}px)` }}
			>
				{words.map((word, wordIndex) => (
					<TypingWord
						key={wordIndex}
						word={word}
						wordIndex={wordIndex}
						currentWordIndex={currentWordIndex}
						currentLetterIndex={currentLetterIndex}
					/>
				))}
			</div>
		</div>
	);
}

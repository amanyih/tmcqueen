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
				className="relative select-none text-[24px] font-normal tracking-[-0.01em] text-foreground transition-transform duration-200 ease-out md:text-[30px]"
				style={{ transform: `translateY(-${offset}px)` }}
			>
				{groupWords(words).map((group) => (
					// A word and its trailing space wrap together, so lines never
					// start with a space.
					<span key={group[0]} className="inline-block whitespace-nowrap">
						{group.map((wordIndex) => (
							<TypingWord
								key={wordIndex}
								word={words[wordIndex]}
								wordIndex={wordIndex}
								currentWordIndex={currentWordIndex}
								currentLetterIndex={currentLetterIndex}
							/>
						))}
					</span>
				))}
			</div>
		</div>
	);
}

/** Index groups: each word followed by its separating space(s). */
function groupWords(words: WordType[]): number[][] {
	const groups: number[][] = [];
	words.forEach((word, index) => {
		const isSpace = word.letters.length === 1 && word.letters[0].char === " ";
		if (isSpace && groups.length) groups[groups.length - 1].push(index);
		else groups.push([index]);
	});
	return groups;
}

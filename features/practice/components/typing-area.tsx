"use client";

import { useLayoutEffect, useRef, useState } from "react";
import { languageInfo } from "@/features/shared/languages";
import { usePreferences } from "@/features/shared/store/preferences";
import { cn } from "@/lib/utils";
import type { WordType } from "@/types";
import { TypingWord } from "./TypingWords";

type TypingAreaProps = {
	words: WordType[];
	currentWordIndex: number;
	currentLetterIndex: number;
	/** Visible lines; the caret's line is kept second from the top. */
	lines?: number;
	/** Language id (sets text direction and `lang` for correct shaping). */
	language?: string;
	/** Letters to underline while still to be typed (adaptive focus). */
	targets?: string[];
	/** Overrides the text size preference (e.g. the full-screen race). */
	size?: "sm" | "md" | "lg" | "xl";
};

/** Letters only, so they're safe inside an attribute selector. */
const targetRule = (targets: string[]) => {
	const letters = targets.filter((t) => /^\p{L}$/u.test(t));
	if (!letters.length) return "";
	return `${letters
		.map((l) => `[data-targets] [data-status="pending"][data-char="${l}"]`)
		.join(
			",",
		)}{text-decoration:underline dotted hsl(var(--primary) / 0.7);text-decoration-thickness:2px;text-underline-offset:0.28em}`;
};

/** Renders the words in a fixed-height window that scrolls with the caret. */
export function TypingArea({
	words,
	currentWordIndex,
	currentLetterIndex,
	lines,
	language,
	targets,
	size,
}: TypingAreaProps) {
	const info = language ? languageInfo(language) : undefined;
	const prefs = usePreferences();
	const visibleLines = lines ?? prefs.lines;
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
	}, [currentWordIndex, words.length, prefs.textSize, prefs.typingFont, size]);

	return (
		<div
			className="relative w-full max-w-5xl overflow-hidden"
			style={{ height: lineHeight ? lineHeight * visibleLines : undefined }}
			dir={info?.dir}
			lang={info?.code}
			data-caret={prefs.caret}
			data-blink={prefs.caretBlink ? "on" : "off"}
			data-highlight={prefs.highlightWord ? "on" : "off"}
			data-targets={prefs.targetHighlight && targets?.length ? "" : undefined}
		>
			{prefs.targetHighlight && targets?.length ? (
				<style>{targetRule(targets)}</style>
			) : null}
			<div
				ref={textRef}
				className={cn(
					"relative select-none font-normal tracking-[-0.01em] text-foreground transition-transform duration-200 ease-out",
					fontClass[prefs.typingFont],
					sizeClass[size ?? prefs.textSize],
				)}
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

const fontClass = {
	sans: "font-sans",
	mono: "font-mono",
	serif: "font-serif",
} as const;

const sizeClass = {
	sm: "text-[19px] md:text-[22px]",
	md: "text-[24px] md:text-[30px]",
	lg: "text-[28px] md:text-[36px]",
	xl: "text-[24px] sm:text-[32px] md:text-[44px]",
} as const;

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

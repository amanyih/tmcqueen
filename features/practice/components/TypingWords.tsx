import { memo } from "react";
import { cn } from "@/lib/utils";
import type { WordType } from "@/types";

type TypingWordProps = {
	word: WordType;
	wordIndex: number;
	currentWordIndex: number;
	currentLetterIndex: number;
};

const statusClass = {
	correct: "text-foreground",
	incorrect: "text-error underline decoration-error/50 underline-offset-4",
	pending: "text-subtle",
} as const;

function TypingWordImpl({
	word,
	wordIndex,
	currentWordIndex,
	currentLetterIndex,
}: TypingWordProps) {
	const isSpace = word.letters.length === 1 && word.letters[0].char === " ";
	const isActive = wordIndex === currentWordIndex;

	return (
		<span
			data-word={wordIndex}
			className={cn("inline-block leading-[1.6]", isSpace && "w-[0.6em]")}
		>
			{word.letters.map((letter, letterIndex) => (
				<span
					key={letterIndex}
					data-status={letter.status}
					className={cn(
						"relative",
						statusClass[letter.status],
						isSpace && letter.status === "incorrect" && "bg-error/25",
					)}
				>
					{isActive && letterIndex === currentLetterIndex && (
						<span
							className="absolute -left-px top-[12%] h-[76%] w-[2px] rounded-full bg-caret animate-blink"
							aria-hidden="true"
						/>
					)}
					{isSpace ? " " : letter.char}
				</span>
			))}
		</span>
	);
}

/** Only the active word and words whose letters changed re-render. */
export const TypingWord = memo(
	TypingWordImpl,
	(prev, next) =>
		prev.word === next.word &&
		(prev.wordIndex === prev.currentWordIndex) ===
			(next.wordIndex === next.currentWordIndex) &&
		(next.wordIndex !== next.currentWordIndex ||
			prev.currentLetterIndex === next.currentLetterIndex),
);

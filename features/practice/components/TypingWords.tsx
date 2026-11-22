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
	correct: "text-success",
	incorrect: "text-destructive underline decoration-destructive/60",
	pending: "text-muted-foreground/60",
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
					className={cn(
						"relative",
						statusClass[letter.status],
						isSpace && letter.status === "incorrect" && "bg-destructive/30",
					)}
				>
					{isActive && letterIndex === currentLetterIndex && (
						<span
							className="absolute -left-px top-[10%] h-[80%] w-[2px] bg-primary animate-blink"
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

import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import type { LetterType, WordType } from "@/types";

export function cn(...inputs: ClassValue[]) {
	return twMerge(clsx(inputs));
}

export function parseText(text: string[]): WordType[] {
	const words: WordType[] = [];

	text.forEach((word) => {
		word = word.trim();
		const letters: LetterType[] = Array.from(word).map((char) => ({
			char,
			status: "pending",
		}));

		words.push({ letters, completed: false });
		words.push({
			letters: [{ char: " ", status: "pending" }],
			completed: false,
		});
	});

	if (words.length > 0) {
		words.pop();
	}

	return words;
}

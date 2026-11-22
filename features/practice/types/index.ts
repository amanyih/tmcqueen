import type { ReactNode } from "react";

export type ModeType = "words" | "time";

/** Seconds (time) or words (words). Presets exist; any length in range works. */
export type SubModeType = number;

export type WordsRequest = {
	punctuation: boolean;
	numbers: boolean;
	language: string;
	count: number;
};

export type LetterType = {
	char: string;
	status: "correct" | "incorrect" | "pending";
	/** What the user actually typed at this position, if anything. */
	typed?: string;
};

export type WordType = {
	letters: LetterType[];
	completed: boolean;
	startTimestamp?: number;
	endTimestamp?: number;
	duration?: number;
	correct?: boolean;
};

export enum SUBMODE {
	TWENTY_FIVE = 25,
	FIFTY = 50,
	HUNDRED = 100,

	FIFTEEN_SECONDS = 15,
	THIRTY_SECONDS = 30,
	SIXTY_SECONDS = 60,
	ONE_TWENTY = 120,
}

export type ControlPanelOptionType = {
	label: string;
	value: string;
	icon?: ReactNode;
};

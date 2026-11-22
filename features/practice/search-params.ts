import type { ModeType, SubModeType } from "./types";

export type PracticeParams = {
	mode: ModeType;
	subMode: SubModeType;
	language: "english" | "amharic";
	punctuation: boolean;
	numbers: boolean;
};

export const practiceDefaults: PracticeParams = {
	mode: "time",
	subMode: 15,
	language: "english",
	punctuation: false,
	numbers: false,
};

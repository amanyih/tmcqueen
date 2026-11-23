import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { LayoutId } from "../keyboard/layouts";

export type TypingFont = "sans" | "mono" | "serif";
export type TextSize = "sm" | "md" | "lg" | "xl";
export type CaretStyle = "line" | "block" | "underline";

export type Preferences = {
	typingFont: TypingFont;
	textSize: TextSize;
	caret: CaretStyle;
	caretBlink: boolean;
	highlightWord: boolean;
	/** Adaptive practice: underline the letters this round targets. */
	targetHighlight: boolean;
	lines: 2 | 3 | 4;
	liveStats: boolean;
	/** Practice: the caret waits for the right key. */
	stopOnError: boolean;
	keySound: boolean;
	/** Hide everything but the text while a test is running. */
	focusMode: boolean;
	reduceMotion: boolean;
	/** Practice: on-screen keyboard showing the next key. */
	keyboardGuide: boolean;
	/** Practice: hands under the keyboard showing which finger to use. */
	keyboardHands: boolean;
	/** Physical layout for the guide and heatmaps ("auto" = the language's). */
	keyboardLayout: LayoutId | "auto";
};

export const DEFAULT_PREFERENCES: Preferences = {
	typingFont: "sans",
	textSize: "md",
	caret: "line",
	caretBlink: true,
	highlightWord: true,
	targetHighlight: true,
	lines: 3,
	liveStats: true,
	stopOnError: false,
	keySound: false,
	focusMode: false,
	reduceMotion: false,
	keyboardGuide: true,
	keyboardHands: true,
	keyboardLayout: "auto",
};

type Store = Preferences & {
	set: (update: Partial<Preferences>) => void;
	reset: () => void;
};

/** Per-browser typing and display preferences. */
export const usePreferences = create<Store>()(
	persist(
		(set) => ({
			...DEFAULT_PREFERENCES,
			set: (update) => set(update),
			reset: () => set(DEFAULT_PREFERENCES),
		}),
		{
			name: "tmq-preferences",
			storage: createJSONStorage(() => localStorage),
			version: 1,
			// Rehydrated after mount (PreferencesEffects) so the server and the
			// first client render agree.
			skipHydration: true,
		},
	),
);

/** Whether a test is in progress (focus mode hides the chrome). */
export const useTypingFocus = create<{
	active: boolean;
	setActive: (active: boolean) => void;
}>((set) => ({ active: false, setActive: (active) => set({ active }) }));

import { create } from "zustand";

type PracticeState = {
	isTyping: boolean;
	currentWordIndex: number;
	countdown: number;
	reset?: () => void;
};

type PracticeActions = {
	startTyping: () => void;
	setCurrentWordIndex: (index: number) => void;
	restart: (initialCountdown?: number) => void;
	setReset: (reset: () => void) => void;
	decrementCountdown: () => void;
	setCountdown: (countdown: number) => void;
};

export const usePracticeStore = create<PracticeState & PracticeActions>(
	(set) => ({
		isTyping: false,
		currentWordIndex: 0,
		countdown: 30, // Default fallback
		startTyping: () => set((_state) => ({ isTyping: true })),
		restart: (initialCountdown) => {
			set((state) => {
				state.reset?.();
				return {
					isTyping: false,
					currentWordIndex: 0,
					countdown: initialCountdown ?? state.countdown,
				};
			});
		},
		setCurrentWordIndex: (currentWordIndex: number) => {
			set((_state) => ({ currentWordIndex }));
		},
		setReset: (reset: () => void) => set((_state) => ({ reset })),
		decrementCountdown: () => {
			set((state) => {
				if (state.countdown === 0) {
					// Don't auto-reset countdown here, just stop typing
					return { isTyping: false };
				}
				return { countdown: state.countdown - 1 };
			});
		},
		setCountdown: (countdown: number) => set((_state) => ({ countdown })),
	}),
);

"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { RotateCcw } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
	ControlPanel,
	Result,
	type SaveState,
	TypingArea,
	TypingInput,
	type TypingInputHandle,
} from "@/features/practice/components";
import {
	attemptedWords,
	completedWordCount,
	type EngineState,
} from "@/features/practice/engine/typing-engine";
import {
	useCountdown,
	useTypingSession,
} from "@/features/practice/hooks/use-typing-session";
import type { PracticeParams } from "@/features/practice/search-params";
import { ProgressBar } from "@/features/shared/components";
import { usePracticeParams } from "@/hooks/use-practice-params";
import { analyzer, keySpacing } from "@/lib/analyzer";
import { get, post } from "@/lib/api-client";
import { getWords } from "@/lib/word-reader";
import { useAuthStore, useUIStore } from "@/store";

/** Enough words that fast typists rarely reach the end before a refill. */
const initialWordCount = (params: PracticeParams) =>
	params.mode === "time" ? Math.max(60, params.subMode * 3) : params.subMode;

function saveResult(
	params: PracticeParams,
	state: EngineState,
	durationMs: number,
	analysis: ReturnType<typeof analyzer>,
): Promise<SaveState> {
	return post("/result", {
		attemptId: crypto.randomUUID(),
		wpm: analysis.wpm,
		rawWpm: analysis.rawWpm,
		accuracy: analysis.accuracy,
		charactersTotal: analysis.totalCharacters,
		mode: params.mode === "time" ? "TIME" : "WORDS",
		submode: params.subMode,
		punctuation: params.punctuation,
		numbers: params.numbers,
		testLanguage: params.language,
		keySpacing: keySpacing(state.keystrokes),
		keyDuration: [],
		duration: durationMs,
	}).then(
		(saved) => {
			for (const badge of (
				saved as { newBadges?: { name: string; xp: number }[] }
			).newBadges ?? []) {
				toast.success(`Badge unlocked: ${badge.name}`, {
					description: `+${badge.xp} XP`,
				});
			}
			return "saved" as const;
		},
		() => {
			toast.error("Could not save your result", {
				description: "Check your connection and try again.",
			});
			return "failed" as const;
		},
	);
}

type PracticeDefaults = { mode: "TIME" | "WORDS"; time: number; words: number };

/** Applies the signed-in user's default test when the URL doesn't pick one. */
function useSavedDefaults(
	signedIn: boolean,
	setParams: ReturnType<typeof usePracticeParams>[1],
) {
	const searchParams = useSearchParams();
	const config = useQuery({
		queryKey: ["configuration"],
		queryFn: () => get<PracticeDefaults>("/configuration/me"),
		enabled: signedIn,
	});
	const applied = useRef(false);
	useEffect(() => {
		if (applied.current || !config.data) return;
		applied.current = true;
		if (searchParams.has("mode") || searchParams.has("subMode")) return;
		const mode = config.data.mode === "WORDS" ? "words" : "time";
		setParams({
			mode,
			subMode: (mode === "words"
				? config.data.words
				: config.data.time) as PracticeParams["subMode"],
		});
	}, [config.data, searchParams, setParams]);
}

function PracticeContent() {
	const [params, setParams] = usePracticeParams();
	const { mode, subMode, language, punctuation, numbers } = params;
	const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
	const queryClient = useQueryClient();
	useSavedDefaults(isAuthenticated, setParams);
	const modalOpen = useUIStore((s) => s.modal.isOpen);
	const openModal = useUIStore((s) => s.openModal);
	const inputRef = useRef<TypingInputHandle>(null);

	const request = { language, punctuation, numbers };
	const { state, ready, type, backspace, restart } = useTypingSession({
		resetKey: `${mode}:${subMode}:${language}:${punctuation}:${numbers}`,
		loadText: () => getWords({ ...request, count: initialWordCount(params) }),
		loadMore:
			mode === "time" ? () => getWords({ ...request, count: 50 }) : undefined,
	});

	const timeLimit = mode === "time" ? subMode : null;
	const remaining = useCountdown(
		state.startedAt,
		timeLimit,
		state.finishedAt !== null,
	);
	const timeUp =
		timeLimit !== null && state.startedAt !== null && remaining === 0;
	const done = timeUp || state.finishedAt !== null;
	const wordsDone = completedWordCount(state);

	const finish = useCallback(() => {
		if (state.startedAt === null) return;
		const durationMs =
			timeLimit !== null
				? timeLimit * 1000
				: Math.max((state.finishedAt ?? Date.now()) - state.startedAt, 1);
		const deadline = state.startedAt + durationMs;
		const analysis = analyzer(
			timeLimit !== null ? attemptedWords(state) : state.words,
			durationMs,
			`${mode} ${subMode} · ${language}`,
			state.keystrokes.filter((k) => k.t <= deadline),
		);

		const save: Promise<SaveState> | SaveState = isAuthenticated
			? saveResult(params, state, durationMs, analysis).then((status) => {
					void queryClient.invalidateQueries({ queryKey: ["me"] });
					return status;
				})
			: "guest";

		openModal(
			"Test complete",
			<Result analysisResult={analysis} save={save} />,
		);
		restart();
	}, [
		isAuthenticated,
		language,
		mode,
		openModal,
		params,
		queryClient,
		restart,
		state,
		subMode,
		timeLimit,
	]);

	// Finish exactly once per attempt (identified by its start time).
	const finishedAttempt = useRef<number | null>(null);
	useEffect(() => {
		if (done && state.startedAt !== finishedAttempt.current) {
			finishedAttempt.current = state.startedAt;
			finish();
		}
	}, [done, finish, state.startedAt]);

	// Return focus to the test when the result dialog closes.
	useEffect(() => {
		if (!modalOpen) inputRef.current?.focus();
	}, [modalOpen]);

	const progress =
		timeLimit !== null
			? ((timeLimit - (remaining ?? timeLimit)) / timeLimit) * 100
			: (wordsDone / subMode) * 100;

	return (
		<main className="flex-grow px-4 md:px-8 py-8">
			<div className="mx-auto flex max-w-5xl flex-col items-center gap-8">
				<ControlPanel />

				<div className="flex w-full items-center gap-6">
					<span
						className="w-20 text-3xl font-bold tabular-nums text-primary"
						aria-live="off"
					>
						{timeLimit !== null ? remaining : `${wordsDone}/${subMode}`}
					</span>
					<ProgressBar value={progress} />
				</div>

				<TypingInput
					ref={inputRef}
					label="Typing practice input"
					onChar={type}
					onBackspace={backspace}
					onEscape={restart}
					disabled={!ready || modalOpen || done}
				>
					<TypingArea
						words={state.words}
						currentWordIndex={state.wordIndex}
						currentLetterIndex={state.letterIndex}
					/>
				</TypingInput>

				<div className="flex flex-col items-center gap-2">
					<Button
						variant="ghost"
						size="icon"
						onClick={restart}
						aria-label="Restart test"
						title="Restart (Esc)"
					>
						<RotateCcw className="h-6 w-6" />
					</Button>
					<p className="text-xs text-muted-foreground">
						<kbd className="rounded border border-border px-1">esc</kbd> restart
						{!isAuthenticated && " · log in to save your results"}
					</p>
				</div>
			</div>
		</main>
	);
}

export default function Practice() {
	return (
		<Suspense fallback={null}>
			<PracticeContent />
		</Suspense>
	);
}

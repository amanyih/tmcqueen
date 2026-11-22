"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { RotateCcw } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
	ControlPanel,
	TypingArea,
	TypingInput,
	type TypingInputHandle,
} from "@/features/practice/components";
import {
	PracticeResults,
	type SaveState,
	type TestLabel,
} from "@/features/practice/components/results/practice-results";
import {
	computeMetrics,
	type PracticeMetrics,
} from "@/features/practice/engine/metrics";
import {
	attemptedWords,
	completedWordCount,
	sourceWords,
} from "@/features/practice/engine/typing-engine";
import {
	useCountdown,
	useTypingSession,
} from "@/features/practice/hooks/use-typing-session";
import { stashPendingResult } from "@/features/practice/lib/pending-result";
import { submitResult } from "@/features/practice/lib/submit-result";
import type { PracticeParams } from "@/features/practice/search-params";
import type { PersonalBestRow } from "@/features/profile/types";
import { ProgressBar } from "@/features/shared/components";
import { usePracticeParams } from "@/hooks/use-practice-params";
import { get } from "@/lib/api-client";
import { getWords } from "@/lib/word-reader";
import { useAuthStore } from "@/store";

/** Enough words that fast typists rarely reach the end before a refill. */
const initialWordCount = (params: PracticeParams) =>
	params.mode === "time" ? Math.max(60, params.subMode * 3) : params.subMode;

function buildResultPayload(params: PracticeParams, metrics: PracticeMetrics) {
	return {
		attemptId: crypto.randomUUID(),
		wpm: metrics.wpm,
		rawWpm: metrics.rawWpm,
		accuracy: metrics.accuracy,
		charactersTotal: metrics.chars.keystrokes,
		mode: params.mode === "time" ? "TIME" : "WORDS",
		submode: params.subMode,
		punctuation: params.punctuation,
		numbers: params.numbers,
		testLanguage: params.language,
		keySpacing: metrics.keySpacing,
		duration: metrics.durationMs,
		consistency: metrics.consistency,
		burst: metrics.burst,
		charStats: metrics.chars,
		wpmSeries: metrics.series.map((s) => s.wpm),
		rawSeries: metrics.series.map((s) => s.raw),
		errorSeries: metrics.series.map((s) => s.errors),
	};
}

/** Words that exercise the given keys, topped up with ordinary words. */
async function drillWords(params: PracticeParams, keys: string[]) {
	const count = initialWordCount(params);
	const pool = await getWords({
		language: params.language,
		punctuation: false,
		numbers: false,
		count: 800,
	});
	const lower = keys.map((k) => k.toLowerCase());
	const matching = pool.filter((w) =>
		lower.some((k) => w.toLowerCase().includes(k)),
	);
	const source = matching.length >= 10 ? matching : pool;
	return Array.from(
		{ length: count },
		() => source[Math.floor(Math.random() * source.length)],
	);
}

type Finished = {
	metrics: PracticeMetrics;
	test: TestLabel;
	save: Promise<SaveState> | SaveState;
	previousBest?: number | null;
	text: string[];
};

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
	const inputRef = useRef<TypingInputHandle>(null);
	const [finished, setFinished] = useState<Finished | null>(null);
	const bests = useQuery({
		queryKey: ["me", "bests"],
		queryFn: () => get<PersonalBestRow[]>("/result/me/bests"),
		enabled: isAuthenticated,
	});

	const request = { language, punctuation, numbers };
	const resetKey = `${mode}:${subMode}:${language}:${punctuation}:${numbers}`;
	const { state, ready, type, backspace, restart } = useTypingSession({
		resetKey,
		loadText: () => getWords({ ...request, count: initialWordCount(params) }),
		loadMore:
			mode === "time" ? () => getWords({ ...request, count: 50 }) : undefined,
	});

	// Changing the test settings leaves the results screen.
	// biome-ignore lint/correctness/useExhaustiveDependencies: resetKey is the trigger
	useEffect(() => setFinished(null), [resetKey]);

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
		const metrics = computeMetrics({
			words: timeLimit !== null ? attemptedWords(state) : state.words,
			keystrokes: state.keystrokes,
			startedAt: state.startedAt,
			durationMs,
		});

		const payload = buildResultPayload(params, metrics);
		let save: Promise<SaveState> | SaveState = "guest";
		let previousBest: number | null | undefined;
		if (isAuthenticated) {
			if (bests.data) {
				const row = bests.data.find(
					(b) =>
						b.mode === payload.mode &&
						b.submode === subMode &&
						b.testLanguage === language,
				);
				previousBest = row ? row.wpm : null;
			}
			save = submitResult(payload).then((status) => {
				void queryClient.invalidateQueries({ queryKey: ["me"] });
				return status;
			});
		} else {
			stashPendingResult(payload);
		}

		setFinished({
			metrics,
			test: { mode, subMode, language, punctuation, numbers },
			save,
			previousBest,
			text: sourceWords(state),
		});
	}, [
		bests.data,
		isAuthenticated,
		language,
		mode,
		numbers,
		params,
		punctuation,
		queryClient,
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

	const startNew = useCallback(
		(text?: Promise<string[]> | string[]) => {
			setFinished(null);
			restart(text);
		},
		[restart],
	);

	// Esc on the results screen moves on, like it restarts during a test.
	useEffect(() => {
		if (!finished) return;
		const onKey = (event: KeyboardEvent) => {
			if (event.key === "Escape") startNew();
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [finished, startNew]);

	// Back to the text: focus it once it's loaded.
	useEffect(() => {
		if (!finished && ready) inputRef.current?.focus();
	}, [finished, ready]);

	const progress =
		timeLimit !== null
			? ((timeLimit - (remaining ?? timeLimit)) / timeLimit) * 100
			: (wordsDone / subMode) * 100;

	return (
		<main className="flex-grow px-4 py-10 md:px-8">
			<div className="mx-auto flex max-w-5xl flex-col items-center gap-10">
				<ControlPanel />

				{finished ? (
					<PracticeResults
						key={finished.metrics.durationMs + finished.text.join("").length}
						metrics={finished.metrics}
						test={finished.test}
						save={finished.save}
						previousBest={finished.previousBest}
						onNext={() => startNew()}
						onRetry={() => startNew(finished.text)}
						onDrill={(keys) => startNew(drillWords(params, keys))}
					/>
				) : (
					<>
						<div className="flex w-full flex-col gap-3">
							<span
								className="font-mono text-2xl tabular-nums text-primary"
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
							onEscape={() => startNew()}
							disabled={!ready || done}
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
								onClick={() => startNew()}
								aria-label="Restart test"
								title="Restart (Esc)"
							>
								<RotateCcw className="h-5 w-5" />
							</Button>
							<p className="text-xs text-subtle">
								<kbd className="rounded border px-1 font-mono">esc</kbd> restart
								{!isAuthenticated && " · log in to save your results"}
							</p>
						</div>
					</>
				)}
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

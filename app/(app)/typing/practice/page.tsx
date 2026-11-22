"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import {
	ControlPanel,
	TypingArea,
	TypingInput,
	type TypingInputHandle,
} from "@/features/practice/components";
import { LapHud } from "@/features/practice/components/lap-hud";
import {
	describeTest,
	PracticeResults,
	type SaveState,
	type TestLabel,
} from "@/features/practice/components/results/practice-results";
import { SessionPanel } from "@/features/practice/components/session-panel";
import {
	computeMetrics,
	type PracticeMetrics,
} from "@/features/practice/engine/metrics";
import {
	attemptedWords,
	completedWordCount,
	sourceWords,
} from "@/features/practice/engine/typing-engine";
import { useSessionLaps } from "@/features/practice/hooks/use-session-laps";
import {
	useCountdown,
	useTypingSession,
} from "@/features/practice/hooks/use-typing-session";
import { statMaps } from "@/features/practice/lib/key-stat-maps";
import { addLocalStats } from "@/features/practice/lib/local-key-stats";
import { stashPendingResult } from "@/features/practice/lib/pending-result";
import { submitResult } from "@/features/practice/lib/submit-result";
import type { PracticeParams } from "@/features/practice/search-params";
import type { PersonalBestRow } from "@/features/profile/types";
import { keyTick } from "@/features/shared/lib/key-sound";
import {
	usePreferences,
	useTypingFocus,
} from "@/features/shared/store/preferences";
import { usePracticeParams } from "@/hooks/use-practice-params";
import { get } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { getWords } from "@/lib/word-reader";
import { useAuthStore } from "@/store";

/** Enough words that fast typists rarely reach the end before a refill. */
const initialWordCount = (params: PracticeParams) =>
	params.mode === "time"
		? Math.min(300, Math.max(60, params.subMode * 3))
		: params.subMode;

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
		keySpacing: metrics.keySpacing.slice(0, 20_000),
		duration: metrics.durationMs,
		consistency: metrics.consistency,
		burst: metrics.burst,
		charStats: metrics.chars,
		wpmSeries: metrics.series.map((s) => s.wpm),
		rawSeries: metrics.series.map((s) => s.raw),
		errorSeries: metrics.series.map((s) => s.errors),
		...statMaps(metrics),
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

/** 45 → "45s", 299 → "4:59" (a ticking clock, not a description). */
function countdownLabel(seconds: number) {
	if (seconds < 60) return `${seconds}s`;
	return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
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
	const session = useSessionLaps();
	const bests = useQuery({
		queryKey: ["me", "bests"],
		queryFn: () => get<PersonalBestRow[]>("/result/me/bests"),
		enabled: isAuthenticated,
	});

	const request = { language, punctuation, numbers };
	const resetKey = `${mode}:${subMode}:${language}:${punctuation}:${numbers}`;
	const prefs = usePreferences();
	const setFocusing = useTypingFocus((s) => s.setActive);
	const {
		state,
		ready,
		type: typeChar,
		backspace,
		deleteWord,
		restart,
	} = useTypingSession({
		strict: prefs.stopOnError,
		resetKey,
		loadText: () => getWords({ ...request, count: initialWordCount(params) }),
		loadMore:
			mode === "time" ? () => getWords({ ...request, count: 50 }) : undefined,
	});

	// Changing the test settings leaves the results screen.
	// biome-ignore lint/correctness/useExhaustiveDependencies: resetKey is the trigger
	useEffect(() => setFinished(null), [resetKey]);

	// Key sound: compare with the expected letter before the engine moves on.
	const type = useCallback(
		(char: string, code?: string) => {
			if (prefs.keySound) {
				const expected =
					state.words[state.wordIndex]?.letters[state.letterIndex]?.char;
				keyTick(expected === char);
			}
			typeChar(char, code);
		},
		[prefs.keySound, state.words, state.wordIndex, state.letterIndex, typeChar],
	);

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

	// Focus mode: hide everything but the text while a test is running.
	const focusing =
		prefs.focusMode && state.startedAt !== null && !done && !finished;
	useEffect(() => {
		setFocusing(focusing);
		return () => setFocusing(false);
	}, [focusing, setFocusing]);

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
			// Guests keep key stats locally (merged on sign-in), so the pending
			// result is saved without them to avoid counting this test twice.
			const { keyStats, bigramStats, ...rest } = payload;
			addLocalStats(language, { keyStats, bigramStats });
			stashPendingResult(rest);
		}

		session.add(
			metrics,
			describeTest({ mode, subMode, language, punctuation, numbers }),
		);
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
		session.add,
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

	const currentBest = !isAuthenticated
		? undefined
		: bests.data
			? (bests.data.find(
					(b) =>
						b.mode === (mode === "time" ? "TIME" : "WORDS") &&
						b.submode === subMode &&
						b.testLanguage === language,
				)?.wpm ?? null)
			: undefined;

	const progress =
		timeLimit !== null
			? ((timeLimit - (remaining ?? timeLimit)) / timeLimit) * 100
			: (wordsDone / subMode) * 100;

	return (
		<main className="container flex-grow py-6 md:py-8">
			{/* Wide screens: the test or report, with this session in a side column. */}
			<div className="mx-auto grid max-w-5xl gap-6 xl:max-w-none xl:grid-cols-[minmax(0,1fr)_19rem]">
				<div className="min-w-0 space-y-6">
					<ControlPanel
						className={cn(
							"transition-opacity duration-300",
							focusing && "pointer-events-none opacity-0",
						)}
					/>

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
							<section
								aria-label="Typing test"
								className="overflow-hidden rounded-2xl border bg-card"
							>
								<div className="px-6 pb-6 pt-7 md:px-10 md:pb-8 md:pt-10">
									<TypingInput
										ref={inputRef}
										label="Typing practice input"
										onChar={type}
										onBackspace={backspace}
										onDeleteWord={deleteWord}
										onEscape={() => startNew()}
										disabled={!ready || done}
									>
										<TypingArea
											language={language}
											words={state.words}
											currentWordIndex={state.wordIndex}
											currentLetterIndex={state.letterIndex}
										/>
									</TypingInput>
								</div>
								<LapHud
									leftLabel={timeLimit !== null ? "time" : "words"}
									leftValue={
										timeLimit !== null
											? countdownLabel(remaining ?? 0)
											: `${wordsDone}/${subMode}`
									}
									progress={progress}
									startedAt={state.startedAt}
									keystrokes={state.keystrokes}
									onRestart={() => startNew()}
									liveStats={prefs.liveStats}
								/>
							</section>
							<p className="text-center text-xs text-subtle">
								<kbd className="rounded border px-1 font-mono">esc</kbd> restart
								{!isAuthenticated && " · log in to save your results"}
							</p>
						</>
					)}
				</div>

				<aside
					aria-label="This session"
					className={cn(
						"transition-opacity duration-300 xl:sticky xl:top-20 xl:self-start",
						focusing && "pointer-events-none opacity-0",
					)}
				>
					<SessionPanel
						laps={session.laps}
						best={currentBest}
						signedIn={isAuthenticated}
						testLabel={describeTest({
							mode,
							subMode,
							language,
							punctuation,
							numbers,
						})
							.split(" · ")
							.slice(0, 2)
							.join(" · ")}
						onDrill={(keys) => startNew(drillWords(params, keys))}
					/>
				</aside>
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

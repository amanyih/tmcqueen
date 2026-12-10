"use client";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import {
	Suspense,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { toast } from "sonner";
import { useAccount } from "@/features/account/use-account";
import { UnrankedResultNotice } from "@/features/account/verify";
import {
	ControlPanel,
	TypingArea,
	TypingInput,
	type TypingInputHandle,
} from "@/features/practice/components";
import { CoachPanel } from "@/features/practice/components/coach-panel";
import { DailyCoach } from "@/features/practice/components/daily-coach";
import { KeyboardGuide } from "@/features/practice/components/keyboard-guide";
import { LapHud } from "@/features/practice/components/lap-hud";
import { ModeRail } from "@/features/practice/components/mode-rail";
import {
	DAILY_LABEL,
	describeTest,
	PracticeResults,
	type SaveState,
	type TestLabel,
} from "@/features/practice/components/results/practice-results";
import { SessionPanel } from "@/features/practice/components/session-panel";
import { FirstResult } from "@/features/practice/components/welcome";
import { DRILLS } from "@/features/practice/engine/drills";
import { updateLesson } from "@/features/practice/engine/lessons";
import {
	computeMetrics,
	type PracticeMetrics,
} from "@/features/practice/engine/metrics";
import {
	emptyModel,
	type SmartModel,
} from "@/features/practice/engine/smart-words";
import {
	attemptedWords,
	completedWordCount,
	sourceWords,
} from "@/features/practice/engine/typing-engine";
import { dailyKey } from "@/features/practice/hooks/use-daily";
import { dailyStreakKey } from "@/features/practice/hooks/use-daily-streak";
import { useLessonProgress } from "@/features/practice/hooks/use-lesson-progress";
import { useSessionLaps } from "@/features/practice/hooks/use-session-laps";
import { useSmartModel } from "@/features/practice/hooks/use-smart-model";
import { useToday } from "@/features/practice/hooks/use-today";
import {
	useCountdown,
	useTypingSession,
} from "@/features/practice/hooks/use-typing-session";
import {
	buildRound,
	lessonOrder,
	type RoundInfo,
} from "@/features/practice/lib/build-round";
import { CUSTOM_EVENT } from "@/features/practice/lib/custom-text";
import {
	localDailyDays,
	recordLocalDay,
} from "@/features/practice/lib/daily-streak";
import { statMaps } from "@/features/practice/lib/key-stat-maps";
import { addLocalStats } from "@/features/practice/lib/local-key-stats";
import {
	clearPendingResult,
	stashPendingResult,
} from "@/features/practice/lib/pending-result";
import { saveResult } from "@/features/practice/lib/submit-result";
import {
	cleanKeys,
	type PracticeKind,
	type PracticeParams,
	usesLength,
} from "@/features/practice/search-params";
import type { PersonalBestRow } from "@/features/profile/types";
import { Confetti } from "@/features/race/components/confetti";
import { resultCardImage } from "@/features/share/card-urls";
import { languageInfo } from "@/features/shared/languages";
import { keyTick } from "@/features/shared/lib/key-sound";
import {
	usePreferences,
	useTypingFocus,
} from "@/features/shared/store/preferences";
import { usePracticeParams } from "@/hooks/use-practice-params";
import { get, post } from "@/lib/api-client";
import { ensureRacer } from "@/lib/guest";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store";
import type { WordType } from "@/types";

type RankedKind = "free" | "adaptive";
const isRanked = (kind: PracticeKind): kind is RankedKind =>
	kind === "free" || kind === "adaptive";

/** How a non-ranked round is labelled in results and the session list. */
function kindLabel(params: PracticeParams) {
	if (params.kind === "drill") {
		const drill = DRILLS.find((d) => d.id === params.drill)?.label ?? "Drill";
		return params.drill === "keys" && params.keys
			? `Drill ${params.keys}`
			: `${drill} drill`;
	}
	if (params.kind === "lesson") return "Lesson";
	if (params.kind === "text") return `${params.passage} passage`;
	if (params.kind === "daily") return DAILY_LABEL;
	if (params.kind === "custom") return "Your text";
	return undefined;
}

function buildResultPayload(
	params: PracticeParams,
	metrics: PracticeMetrics,
	test: TestLabel,
	round: RoundInfo,
) {
	return {
		attemptId: crypto.randomUUID(),
		kind: params.kind,
		...(params.kind === "daily" && round.daily
			? { dailyId: round.daily.id }
			: {}),
		wpm: metrics.wpm,
		rawWpm: metrics.rawWpm,
		accuracy: metrics.accuracy,
		charactersTotal: metrics.chars.keystrokes,
		mode: test.mode === "time" ? "TIME" : "WORDS",
		submode: test.subMode,
		punctuation: test.punctuation,
		numbers: test.numbers,
		testLanguage: params.language,
		// 0.1 ms is plenty, and halves the size of an hour-long test.
		keySpacing: metrics.keySpacing
			.slice(0, 20_000)
			.map((gap) => Math.round(gap * 10) / 10),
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

const isSpaceWord = (w: WordType) =>
	w.letters.length === 1 && w.letters[0].char === " ";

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
	share: () => Promise<{ url: string; image: string }>;
};

/** Where a shared result lives, and its card. */
const resultLinks = (id: string) => ({
	url: `${window.location.origin}/result/${id}`,
	image: resultCardImage(id),
});

/** Runs `make` once; later calls get the same promise (retries on failure). */
function once<T>(make: () => Promise<T>) {
	let made: Promise<T> | null = null;
	return () => {
		made ??= make().catch((error) => {
			made = null;
			throw error;
		});
		return made;
	};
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
	const { kind, mode, subMode, language, punctuation, numbers } = params;
	// A new account's first test (no results yet, on any device; or
	// ?welcome=1 from signup) is framed as its baseline.
	const pageParams = useSearchParams();
	const [welcome, setWelcome] = useState<"intro" | "result" | "done">(() =>
		pageParams.get("welcome") === "1" ? "intro" : "done",
	);
	const account = useAccount();
	useEffect(() => {
		if (account.tests === 0) setWelcome((w) => (w === "done" ? "intro" : w));
	}, [account.tests]);
	const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
	const queryClient = useQueryClient();
	useSavedDefaults(isAuthenticated, setParams);
	const inputRef = useRef<TypingInputHandle>(null);
	const [finished, setFinished] = useState<Finished | null>(null);
	const session = useSessionLaps();
	const [sessionMs, setSessionMs] = useState(0);
	const bests = useQuery({
		queryKey: ["me", "bests"],
		queryFn: () => get<PersonalBestRow[]>("/result/me/bests"),
		enabled: isAuthenticated,
	});
	const today = useToday(isAuthenticated);
	const smart = useSmartModel(language, isAuthenticated);
	const lesson = useLessonProgress(language, isAuthenticated);

	// What the coaching rail shows about the round on screen.
	const [round, setRound] = useState<RoundInfo>({});
	const [model, setModel] = useState<SmartModel>(emptyModel);
	const recent = useRef<string[]>([]);
	const previousPassage = useRef<string | undefined>(undefined);

	const lengthKind = usesLength(kind);
	const timeLimit = lengthKind && mode === "time" ? subMode : null;
	// Adaptive and lesson rounds wait for the typist's data so the first round
	// already fits them.
	const dataReady =
		kind === "lesson"
			? lesson.ready
			: kind === "adaptive" || kind === "drill"
				? !smart.loading
				: true;
	const resetKey = [
		kind,
		params.drill,
		params.keys,
		params.passage,
		lengthKind ? `${mode}:${subMode}` : "",
		language,
		punctuation,
		numbers,
		dataReady,
	].join(":");

	const paramsRef = useRef(params);
	paramsRef.current = params;
	const nextRound = useCallback(
		async (count?: number) => {
			const current = paramsRef.current;
			const built = await buildRound(
				current,
				{
					getModel: smart.getModel,
					getLesson: lesson.getState,
					recent: recent.current,
					previousPassage: previousPassage.current,
				},
				count,
			);
			recent.current = [...recent.current, ...built.words].slice(-80);
			if (built.info.passage) previousPassage.current = built.words.join(" ");
			return built;
		},
		[lesson.getState, smart.getModel],
	);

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
		limitSeconds: timeLimit,
		resetKey,
		loadText: async () => {
			const built = await nextRound();
			setRound(built.info);
			setModel(smart.getModel());
			return built.words;
		},
		loadMore:
			timeLimit !== null ? async () => (await nextRound(50)).words : undefined,
	});

	// Changing the test settings leaves the results screen.
	// biome-ignore lint/correctness/useExhaustiveDependencies: resetKey is the trigger
	useEffect(() => setFinished(null), [resetKey]);

	// Key sound: compare with the expected letter before the engine moves on.
	const type = useCallback(
		(char: string, code?: string, at?: number) => {
			if (prefs.keySound) {
				const expected =
					state.words[state.wordIndex]?.letters[state.letterIndex]?.char;
				keyTick(expected === char);
			}
			typeChar(char, code, at);
		},
		[prefs.keySound, state.words, state.wordIndex, state.letterIndex, typeChar],
	);

	const remaining = useCountdown(
		state.startedAt,
		timeLimit,
		state.finishedAt !== null,
	);
	const timeUp =
		timeLimit !== null && state.startedAt !== null && remaining === 0;
	const done = timeUp || state.finishedAt !== null;
	const wordsDone = completedWordCount(state);
	const totalWords = lengthKind
		? subMode
		: state.words.filter((w) => !isSpaceWord(w)).length;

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
		const text = sourceWords(state);
		const joined = text.join(" ");
		const test: TestLabel = {
			mode: timeLimit !== null ? "time" : "words",
			subMode:
				timeLimit ??
				(lengthKind ? subMode : Math.min(1000, Math.max(5, totalWords))),
			language,
			punctuation: lengthKind ? punctuation : /[.,;:!?"]/.test(joined),
			numbers: lengthKind ? numbers : /\d/.test(joined),
			kind: kindLabel(params),
		};

		const payload = buildResultPayload(params, metrics, test, round);
		const { keyStats, bigramStats } = payload;
		let save: Promise<SaveState> | SaveState = "guest";
		let previousBest: number | null | undefined;
		let share: Finished["share"];
		if (isAuthenticated) {
			if (bests.data && isRanked(kind)) {
				const row = bests.data.find(
					(b) =>
						b.mode === payload.mode &&
						b.submode === test.subMode &&
						b.testLanguage === language,
				);
				previousBest = row ? row.wpm : null;
			}
			smart.record({ keyStats, bigramStats });
			const saving = saveResult(payload);
			save = saving.then(({ status, badges }) => {
				void queryClient.invalidateQueries({ queryKey: ["me"] });
				// New badges are notifications: the bell pops each one up.
				if (badges)
					void queryClient.invalidateQueries({ queryKey: ["notifications"] });
				if (kind === "daily") {
					void queryClient.invalidateQueries({
						queryKey: dailyKey(language),
					});
					void queryClient.invalidateQueries({ queryKey: dailyStreakKey });
				}
				return status;
			});
			// Sharing links to the saved result itself.
			share = once(async () => {
				const { id } = await saving;
				if (!id) throw new Error("Not saved");
				await post(`/result/${id}/share`, {});
				return resultLinks(id);
			});
		} else {
			// Guests keep key stats locally (merged on sign-in), so the pending
			// result is saved without them to avoid counting this test twice.
			const { keyStats: _k, bigramStats: _b, ...rest } = payload;
			addLocalStats(language, { keyStats, bigramStats });
			stashPendingResult(rest);
			// Sharing saves it as a guest (with its key stats, for the report);
			// it moves to their account if they sign up, so drop the pending copy.
			share = once(async () => {
				await ensureRacer();
				// A guest's daily streak lives on this device: hand it to their
				// guest identity so the shared card can show it.
				if (kind === "daily") {
					await post("/daily/streak/merge", {
						dates: localDailyDays(),
					}).catch(() => undefined);
				}
				const saved = await post<Record<string, unknown>, { id: string }>(
					"/result",
					{ ...payload, shared: true },
				);
				clearPendingResult();
				return resultLinks(saved.id);
			});
		}

		if (kind === "lesson") {
			void lessonOrder(language).then((order) => {
				const step = updateLesson(lesson.getState(), order, metrics.keys);
				void lesson.save(step.state);
				if (step.unlockedLetter) {
					toast.success(`New letter unlocked: ${step.unlockedLetter}`, {
						description: "It shows up in the next lesson.",
					});
				}
			});
		}

		session.add(metrics, describeTest(test));
		setSessionMs((ms) => ms + metrics.durationMs);
		setModel(smart.getModel());
		setFinished({ metrics, test, save, previousBest, text, share });
		// The streak counts on this device too (and for guests, only here).
		if (kind === "daily" && round.daily) recordLocalDay(round.daily.date);
		setWelcome((w) => {
			if (w !== "intro") return "done";
			// Onboarding happens once: a reload shouldn't repeat it.
			const url = new URL(window.location.href);
			url.searchParams.delete("welcome");
			window.history.replaceState(window.history.state, "", url);
			return "result";
		});
	}, [
		bests.data,
		isAuthenticated,
		kind,
		language,
		lengthKind,
		lesson,
		numbers,
		params,
		punctuation,
		queryClient,
		round,
		session.add,
		smart,
		state,
		subMode,
		timeLimit,
		totalWords,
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

	// Saving new text in "Your text" starts a round with it.
	useEffect(() => {
		if (kind !== "custom") return;
		const reload = () => startNew();
		window.addEventListener(CUSTOM_EVENT, reload);
		return () => window.removeEventListener(CUSTOM_EVENT, reload);
	}, [kind, startNew]);

	const drillKeys = useCallback(
		(keys: string[]) =>
			setParams({
				kind: "drill",
				drill: "keys",
				keys: cleanKeys(keys.join("")),
			}),
		[setParams],
	);

	// On the results screen Enter or Esc moves on. Nothing is focused, so a
	// stray space (the last key of a test) can't press a button.
	// A daily report has no next lap: today's text is done.
	useEffect(() => {
		if (!finished || kind === "daily") return;
		const onKey = (event: KeyboardEvent) => {
			const target = event.target as HTMLElement | null;
			if (
				target?.closest("input, textarea, select, [role=dialog], [role=menu]")
			)
				return;
			if (event.key === "Escape") startNew();
			else if (event.key === "Enter") {
				// A focused button handles its own Enter.
				if (target?.closest("button, a")) return;
				event.preventDefault();
				startNew();
			}
		};
		window.addEventListener("keydown", onKey);
		return () => window.removeEventListener("keydown", onKey);
	}, [finished, kind, startNew]);

	// The keyboard guide: next key, the last wrong key, and Ctrl/⌘+K.
	const setPrefs = usePreferences((s) => s.set);
	const toggleGuide = useCallback(
		() => setPrefs({ keyboardGuide: !usePreferences.getState().keyboardGuide }),
		[setPrefs],
	);
	useEffect(() => {
		const onKey = (event: KeyboardEvent) => {
			if (
				(event.ctrlKey || event.metaKey) &&
				!event.altKey &&
				event.key.toLowerCase() === "k"
			) {
				event.preventDefault();
				toggleGuide();
			}
		};
		window.addEventListener("keydown", onKey, { capture: true });
		return () =>
			window.removeEventListener("keydown", onKey, { capture: true });
	}, [toggleGuide]);
	const guideLayout = languageInfo(language).layout
		? prefs.keyboardLayout === "auto"
			? languageInfo(language).layout
			: prefs.keyboardLayout
		: null;
	const nextChar =
		state.words[state.wordIndex]?.letters[state.letterIndex]?.char;
	const wrongKey = useMemo(() => {
		const last = state.keystrokes[state.keystrokes.length - 1];
		return last && !last.correct
			? { char: last.typed, n: state.keystrokes.length }
			: null;
	}, [state.keystrokes]);

	// Back to the text: focus it once it's loaded.
	useEffect(() => {
		if (!finished && ready) inputRef.current?.focus();
	}, [finished, ready]);

	const currentBest =
		!isAuthenticated || !isRanked(kind)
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
			: (wordsDone / Math.max(1, totalWords)) * 100;

	const fade = cn(
		"transition-opacity duration-300",
		focusing && "pointer-events-none opacity-0",
	);

	return (
		<main className="container flex-grow py-6 md:py-8">
			{/*
			 * Modes on the left, the text (or lap report) in the middle, coaching
			 * on the right. The mode column shrinks to icons while a report needs
			 * the room.
			 */}
			<div
				className={cn(
					"grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[14rem_minmax(0,1fr)]",
					finished
						? "lg:grid-cols-[3.5rem_minmax(0,1fr)] xl:grid-cols-[3.5rem_minmax(0,1fr)_19rem]"
						: "xl:grid-cols-[14rem_minmax(0,1fr)_19rem]",
				)}
			>
				<aside
					className={cn(fade, "min-w-0 lg:sticky lg:top-20 lg:self-start")}
				>
					<ModeRail
						kind={kind}
						onKind={(next) => setParams({ kind: next })}
						compact={!!finished}
						signedIn={isAuthenticated}
						today={today.data}
						sessionLaps={session.laps.length}
						sessionMs={sessionMs}
					/>
				</aside>

				<div className="min-w-0 space-y-6">
					<ControlPanel className={fade} />

					{welcome === "result" && finished && (
						<>
							{!prefs.reduceMotion && <Confetti />}
							<FirstResult metrics={finished.metrics} />
						</>
					)}
					{finished && <UnrankedResultNotice />}
					{finished ? (
						<PracticeResults
							key={finished.metrics.durationMs + finished.text.join("").length}
							metrics={finished.metrics}
							test={finished.test}
							save={finished.save}
							previousBest={finished.previousBest}
							onNext={() => startNew()}
							onRetry={() => startNew(finished.text)}
							onDrill={drillKeys}
							onShare={finished.share}
						/>
					) : (
						<>
							<section
								aria-label="Typing test"
								className="overflow-hidden rounded-2xl border bg-card"
							>
								<div className="flex min-h-[15rem] items-center px-6 pb-6 pt-7 md:px-10 md:pb-8 md:pt-10 2xl:min-h-[18rem]">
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
											targets={
												kind === "adaptive"
													? round.focus?.keys
													: kind === "lesson"
														? round.lesson?.newest
															? [round.lesson.newest]
															: undefined
														: kind === "drill"
															? round.drillKeys
															: undefined
											}
										/>
									</TypingInput>
								</div>
								<LapHud
									leftLabel={timeLimit !== null ? "time" : "words"}
									leftValue={
										timeLimit !== null
											? countdownLabel(remaining ?? 0)
											: `${wordsDone}/${totalWords}`
									}
									progress={progress}
									startedAt={state.startedAt}
									words={state.words}
									keystrokes={state.keystrokes}
									onRestart={() => startNew()}
									liveStats={prefs.liveStats}
									guide={{ on: prefs.keyboardGuide, toggle: toggleGuide }}
								/>
							</section>
							{prefs.keyboardGuide && (
								<KeyboardGuide
									next={nextChar}
									layout={guideLayout}
									hands={prefs.keyboardHands}
									wrong={wrongKey}
									onHide={toggleGuide}
								/>
							)}
							<p className="text-center text-xs text-subtle">
								<kbd className="rounded border px-1 font-mono">esc</kbd> new
								round
								{round.passage &&
									` · ${round.passage.title}, ${round.passage.author}`}
								{!isAuthenticated && " · log in to save your results"}
							</p>
						</>
					)}
				</div>

				<aside
					aria-label="Coaching"
					className={cn(
						fade,
						"space-y-4 lg:col-start-2 xl:col-start-auto xl:sticky xl:top-20 xl:self-start",
					)}
				>
					{!finished && (
						<CoachPanel
							params={params}
							info={round}
							model={model}
							lesson={lesson.state}
							onParams={setParams}
						/>
					)}
					{/* After a daily run: where it put you on today's board. */}
					{finished && kind === "daily" && (
						<DailyCoach
							language={language}
							after={{ wpm: finished.metrics.wpm, share: finished.share }}
						/>
					)}
					<SessionPanel
						laps={session.laps}
						best={currentBest}
						signedIn={isAuthenticated}
						showBest={isRanked(kind)}
						testLabel={
							lengthKind
								? describeTest({
										mode,
										subMode,
										language,
										punctuation,
										numbers,
									})
										.split(" · ")
										.slice(0, 2)
										.join(" · ")
								: (kindLabel(params) ?? "")
						}
						onDrill={drillKeys}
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

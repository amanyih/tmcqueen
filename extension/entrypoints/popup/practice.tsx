import {
	useCallback,
	useEffect,
	useLayoutEffect,
	useReducer,
	useRef,
	useState,
} from "react";
import {
	buildRound,
	keysRound,
	modelFrom,
	type Round,
} from "@/extension/lib/rounds";
import {
	addResult,
	getResults,
	type PageResult,
	setSettings,
} from "@/extension/lib/store";
import {
	DRILLS,
	type Kind,
	LENGTHS,
	type TestPrefs,
} from "@/extension/lib/test-prefs";
import {
	computeMetrics,
	netCharacters,
	type PracticeMetrics,
} from "@/features/practice/engine/metrics";
import type { SmartModel } from "@/features/practice/engine/smart-words";
import {
	appendWords,
	attemptedWords,
	backspace,
	caretPosition,
	completedWordCount,
	createEngine,
	deleteWord,
	type EngineState,
	typeChar,
} from "@/features/practice/engine/typing-engine";
import { statMaps } from "@/features/practice/lib/key-stat-maps";
import { LANGUAGES, languageInfo } from "@/features/shared/languages";

type Action =
	| { type: "load"; words: string[]; limitMs: number | null }
	| { type: "append"; words: string[] }
	| { type: "char"; char: string; at: number }
	| { type: "backspace"; at: number }
	| { type: "deleteWord"; at: number };

function reducer(state: EngineState, action: Action): EngineState {
	switch (action.type) {
		case "load":
			return createEngine(action.words, { limitMs: action.limitMs });
		case "append":
			return appendWords(state, action.words);
		case "char":
			return typeChar(state, action.char, action.at);
		case "backspace":
			return backspace(state, action.at);
		case "deleteWord":
			return deleteWord(state, action.at);
	}
}

/** When an input event happened, on Date.now()'s clock (as on the site). */
function eventTime(event: { timeStamp: number }) {
	const ago = performance.now() - event.timeStamp;
	return Date.now() - (Number.isFinite(ago) && ago > 0 && ago < 1000 ? ago : 0);
}

const KIND_LABEL: Record<Kind, string> = {
	test: "Typing test",
	adaptive: "Adaptive",
	drill: "Drills",
};

/** What a test was, in words: "30 seconds", "50 words", "Home row". */
function describe(p: TestPrefs) {
	if (p.kind === "drill")
		return DRILLS.find((d) => d.id === p.drill)?.label ?? "Drill";
	const length =
		p.mode === "time" ? `${p.subMode} seconds` : `${p.subMode} words`;
	return p.kind === "adaptive" ? `Adaptive, ${length}` : length;
}

type Finished = { metrics: PracticeMetrics; prefs: TestPrefs; words: string[] };

export function Practice({
	initial,
	onSaved,
}: {
	initial: TestPrefs;
	onSaved: (r: PageResult) => void;
}) {
	const [prefs, setPrefs] = useState(initial);
	const [state, dispatch] = useReducer(reducer, createEngine([]));
	const [round, setRound] = useState<Round | null>(null);
	const [finished, setFinished] = useState<Finished | null>(null);
	const [now, setNow] = useState(Date.now());
	const [focused, setFocused] = useState(false);
	const model = useRef<SmartModel | null>(null);
	const recent = useRef<string[]>([]);
	const input = useRef<HTMLTextAreaElement>(null);
	const refilling = useRef(false);
	const generation = useRef(0);

	const timed = prefs.kind !== "drill" && prefs.mode === "time";
	const limitMs = timed ? prefs.subMode * 1000 : null;

	const focus = useCallback(
		() => input.current?.focus({ preventScroll: true }),
		[],
	);

	/** A new round: `override` repeats or targets specific words. */
	const start = useCallback(async (p: TestPrefs, override?: Round) => {
		const gen = ++generation.current;
		// Clear the finished test first: until the new words arrive, the
		// old one must not count as done again (and be saved twice).
		dispatch({ type: "load", words: [], limitMs: null });
		setFinished(null);
		refilling.current = false;
		if (!model.current) model.current = modelFrom(await getResults());
		const next =
			override ?? (await buildRound(p, model.current, recent.current));
		if (gen !== generation.current) return;
		recent.current = [...recent.current, ...next.words].slice(-80);
		setRound(next);
		const isTimed = p.kind !== "drill" && p.mode === "time";
		dispatch({
			type: "load",
			words: next.words,
			limitMs: isTimed ? p.subMode * 1000 : null,
		});
	}, []);

	// Ready to type as soon as new text is on screen.
	// biome-ignore lint/correctness/useExhaustiveDependencies: refocus on each new round
	useLayoutEffect(() => {
		if (!finished) focus();
	}, [round, finished, focus]);

	// biome-ignore lint/correctness/useExhaustiveDependencies: first round only
	useEffect(() => {
		void start(prefs);
	}, []);

	const change = (patch: Partial<TestPrefs>) => {
		const next = { ...prefs, ...patch };
		setPrefs(next);
		void setSettings({ test: next });
		void start(next);
	};

	// The clock, while a test runs.
	const running = state.startedAt !== null && !finished;
	useEffect(() => {
		if (!running) return;
		const id = setInterval(() => setNow(Date.now()), 100);
		return () => clearInterval(id);
	}, [running]);

	const elapsed =
		state.startedAt === null ? 0 : Math.max(0, now - state.startedAt);
	const timeUp =
		limitMs !== null && state.startedAt !== null && elapsed >= limitMs;
	const done =
		!finished &&
		state.startedAt !== null &&
		(state.finishedAt !== null || timeUp);

	// Endless text for timed tests.
	useEffect(() => {
		if (!round?.more || refilling.current) return;
		if (state.words.length - state.wordIndex > 80) return;
		refilling.current = true;
		const gen = generation.current;
		void round.more().then((words) => {
			if (gen !== generation.current) return;
			dispatch({ type: "append", words });
			refilling.current = false;
		});
	}, [round, state.words.length, state.wordIndex]);

	// Finish: score exactly as the site does, and save. Runs once per test,
	// when it becomes done, with that moment's state.
	// biome-ignore lint/correctness/useExhaustiveDependencies: only the moment a test ends
	useEffect(() => {
		if (!done || state.startedAt === null) return;
		const durationMs =
			limitMs ??
			Math.max(1, (state.finishedAt ?? Date.now()) - state.startedAt);
		const metrics = computeMetrics({
			words: limitMs !== null ? attemptedWords(state) : state.words,
			keystrokes: state.keystrokes,
			startedAt: state.startedAt,
			durationMs,
		});
		const words = state.words
			.filter((w) => !(w.letters.length === 1 && w.letters[0].char === " "))
			.map((w) => w.letters.map((l) => l.char).join(""));
		setFinished({ metrics, prefs, words });
		input.current?.blur();
		if (metrics.chars.keystrokes < 5) return; // nothing worth keeping
		const { keyStats, bigramStats } = statMaps(metrics);
		const result: PageResult = {
			id: Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
				b.toString(16).padStart(2, "0"),
			).join(""),
			at: Date.now(),
			source: "test",
			label: describe(prefs),
			language: prefs.language,
			wpm: metrics.wpm,
			rawWpm: metrics.rawWpm,
			accuracy: metrics.accuracy,
			durationMs: metrics.durationMs,
			chars: metrics.chars.keystrokes,
			mistakes: metrics.chars.incorrect + metrics.chars.corrected,
			site: null,
			keyStats,
			bigramStats,
			synced: false,
		};
		void addResult(result).then(async () => {
			model.current = modelFrom(await getResults());
			onSaved(result);
		});
	}, [done]);

	// Keys on the result screen: Enter for the next test, Esc too.
	useEffect(() => {
		if (!finished) return;
		const onKey = (e: KeyboardEvent) => {
			if (
				e.target instanceof HTMLButtonElement ||
				e.target instanceof HTMLSelectElement
			)
				return;
			if (e.key === "Enter" || e.key === "Escape") {
				e.preventDefault();
				void start(prefs);
			}
		};
		addEventListener("keydown", onKey);
		return () => removeEventListener("keydown", onKey);
	}, [finished, prefs, start]);

	const lastTab = useRef(0);
	const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
		if (e.nativeEvent.isComposing) return;
		if (e.key === "Escape") {
			e.preventDefault();
			void start(prefs);
		} else if (e.key === "Backspace") {
			e.preventDefault();
			const at = eventTime(e.nativeEvent);
			dispatch({
				type: e.ctrlKey || e.altKey || e.metaKey ? "deleteWord" : "backspace",
				at,
			});
		} else if (e.key === "Tab") {
			e.preventDefault();
			lastTab.current = Date.now();
		} else if (e.key === "Enter") {
			e.preventDefault();
			if (Date.now() - lastTab.current < 1000) void start(prefs);
		}
	};
	const composing = useRef(false);
	const flush = (el: HTMLTextAreaElement, at: number) => {
		const value = el.value;
		el.value = "";
		if (done || finished) return;
		for (const ch of Array.from(value)) {
			if (/[\r\n\t]/.test(ch)) continue;
			dispatch({ type: "char", char: ch, at });
		}
	};

	return (
		<div className="practice">
			<Setup prefs={prefs} onChange={change} disabled={running} />

			{finished ? (
				<Result
					finished={finished}
					onNext={() => void start(prefs)}
					onRetry={() =>
						void start(prefs, {
							words: finished.words,
							keys: round?.keys ?? [],
						})
					}
					onDrill={async (keys) =>
						start(prefs, await keysRound(prefs.language, keys))
					}
				/>
			) : (
				<section className="card test" aria-label="Typing test">
					{round?.note && <p className="note">{round.note}</p>}
					{/* biome-ignore lint/a11y/useKeyWithClickEvents: typing goes to the textarea */}
					{/* biome-ignore lint/a11y/noStaticElementInteractions: click only focuses the textarea */}
					<div className="text-wrap" onClick={focus}>
						<textarea
							ref={input}
							className="hidden-input"
							aria-label="Typing test input"
							autoCapitalize="off"
							autoComplete="off"
							autoCorrect="off"
							spellCheck={false}
							onFocus={() => setFocused(true)}
							onBlur={() => setFocused(false)}
							onKeyDown={onKeyDown}
							onPaste={(e) => e.preventDefault()}
							onCompositionStart={() => {
								composing.current = true;
							}}
							onCompositionEnd={(e) => {
								composing.current = false;
								flush(e.currentTarget, eventTime(e.nativeEvent));
							}}
							onInput={(e) => {
								if (!composing.current)
									flush(e.currentTarget, eventTime(e.nativeEvent));
							}}
						/>
						<Words
							state={state}
							language={prefs.language}
							targets={round?.keys ?? []}
							blurred={!focused}
						/>
						{!focused && round && (
							<p className="focus-note">Click here or press any key to type</p>
						)}
					</div>
					<Strip
						state={state}
						elapsed={elapsed}
						limitMs={limitMs}
						onRestart={() => void start(prefs)}
					/>
				</section>
			)}
			<p className="hint">
				<kbd>esc</kbd> new text <span aria-hidden>·</span> <kbd>tab</kbd>{" "}
				<kbd>enter</kbd> restart
			</p>
		</div>
	);
}

function Setup({
	prefs,
	onChange,
	disabled,
}: {
	prefs: TestPrefs;
	onChange: (p: Partial<TestPrefs>) => void;
	disabled: boolean;
}) {
	return (
		<div className="setup" aria-disabled={disabled}>
			<div className="row">
				<fieldset className="segmented" aria-label="Practice">
					{(Object.keys(KIND_LABEL) as Kind[]).map((k) => (
						<button
							key={k}
							type="button"
							aria-pressed={prefs.kind === k}
							onClick={() => onChange({ kind: k })}
						>
							{KIND_LABEL[k]}
						</button>
					))}
				</fieldset>
				<select
					className="language"
					aria-label="Language"
					value={prefs.language}
					onChange={(e) => onChange({ language: e.target.value })}
				>
					{LANGUAGES.map((l) => (
						<option key={l.id} value={l.id}>
							{l.name}
						</option>
					))}
				</select>
			</div>
			<div className="row options">
				{prefs.kind === "drill" ? (
					DRILLS.map((d) => (
						<button
							key={d.id}
							type="button"
							className="chip"
							aria-pressed={prefs.drill === d.id}
							onClick={() => onChange({ drill: d.id })}
						>
							{d.label}
						</button>
					))
				) : (
					<>
						{(["time", "words"] as const).map((m) => (
							<button
								key={m}
								type="button"
								className="chip"
								aria-pressed={prefs.mode === m}
								onClick={() =>
									onChange({ mode: m, subMode: m === "time" ? 30 : 25 })
								}
							>
								{m === "time" ? "Time" : "Words"}
							</button>
						))}
						<span className="divider" aria-hidden />
						{LENGTHS[prefs.mode].map((n) => (
							<button
								key={n}
								type="button"
								className="chip mono"
								aria-pressed={prefs.subMode === n}
								onClick={() => onChange({ subMode: n })}
							>
								{n}
								{prefs.mode === "time" ? "s" : ""}
							</button>
						))}
						<span className="divider" aria-hidden />
						<button
							type="button"
							className="chip"
							aria-pressed={prefs.punctuation}
							onClick={() => onChange({ punctuation: !prefs.punctuation })}
						>
							Punctuation
						</button>
						<button
							type="button"
							className="chip"
							aria-pressed={prefs.numbers}
							onClick={() => onChange({ numbers: !prefs.numbers })}
						>
							Numbers
						</button>
					</>
				)}
			</div>
		</div>
	);
}

/** The text, three lines at a time, the caret's line kept second. */
function Words({
	state,
	language,
	targets,
	blurred,
}: {
	state: EngineState;
	language: string;
	targets: string[];
	blurred: boolean;
}) {
	const info = languageInfo(language);
	const box = useRef<HTMLDivElement>(null);
	const [offset, setOffset] = useState(0);
	const [lineHeight, setLineHeight] = useState<number | null>(null);
	// Underline a few focus keys; a whole row of them would just be noise.
	const targetSet = new Set(
		targets.length <= 5 ? targets.map((t) => t.toLocaleLowerCase()) : [],
	);

	// Re-measure when the caret moves to another word or words are added.
	// biome-ignore lint/correctness/useExhaustiveDependencies: those are the triggers
	useLayoutEffect(() => {
		const active = box.current?.querySelector<HTMLElement>(
			`[data-word="${state.wordIndex}"]`,
		);
		if (!active) return setOffset(0);
		const h = active.offsetHeight;
		setLineHeight(h);
		setOffset(Math.max(0, active.offsetTop - h));
	}, [state.wordIndex, state.words.length]);

	// Words and their following space wrap together.
	const groups: number[][] = [];
	state.words.forEach((w, i) => {
		const isSpace = w.letters.length === 1 && w.letters[0].char === " ";
		if (isSpace && groups.length) groups[groups.length - 1].push(i);
		else groups.push([i]);
	});

	return (
		<div
			className={`words${blurred ? " blurred" : ""}`}
			style={{ height: lineHeight ? lineHeight * 3 : undefined }}
			dir={info.dir}
			lang={info.code}
		>
			<div
				ref={box}
				className="words-inner"
				style={{ transform: `translateY(-${offset}px)` }}
			>
				{groups.map((group) => (
					<span key={group[0]} className="group">
						{group.map((wi) => {
							const word = state.words[wi];
							const isSpace =
								word.letters.length === 1 && word.letters[0].char === " ";
							const active = wi === state.wordIndex;
							return (
								<span
									key={wi}
									data-word={wi}
									className={`word${isSpace ? " space" : ""}${active && !isSpace ? " active" : ""}`}
								>
									{word.letters.map((l, li) => (
										<span
											key={li}
											className={`l ${l.status}${l.status === "pending" && targetSet.has(l.char.toLocaleLowerCase()) ? " target" : ""}`}
										>
											{active &&
												li === state.letterIndex &&
												state.finishedAt === null && (
													<span className="caret" aria-hidden />
												)}
											{isSpace ? " " : l.char}
										</span>
									))}
								</span>
							);
						})}
					</span>
				))}
			</div>
		</div>
	);
}

function Strip({
	state,
	elapsed,
	limitMs,
	onRestart,
}: {
	state: EngineState;
	elapsed: number;
	limitMs: number | null;
	onRestart: () => void;
}) {
	const started = state.startedAt !== null;
	const correct = state.keystrokes.filter((k) => k.correct).length;
	const wpm =
		started && elapsed > 1500
			? Math.round(netCharacters(state.words) / 5 / (elapsed / 60_000))
			: null;
	const acc = state.keystrokes.length
		? Math.round((correct / state.keystrokes.length) * 100)
		: null;
	const total = state.words.filter(
		(w) => !(w.letters.length === 1 && w.letters[0].char === " "),
	).length;
	const pct =
		limitMs !== null
			? Math.min(100, (elapsed / limitMs) * 100)
			: Math.min(
					100,
					(caretPosition(state) /
						Math.max(
							1,
							state.words.reduce((n, w) => n + w.letters.length, 0),
						)) *
						100,
				);
	const left =
		limitMs !== null
			? `${Math.max(0, Math.ceil((limitMs - elapsed) / 1000))}s`
			: `${completedWordCount(state)}/${total}`;
	return (
		<div className="strip">
			<dl className="readouts">
				<div>
					<dt>{limitMs !== null ? "time" : "words"}</dt>
					<dd>{left}</dd>
				</div>
				<div>
					<dt>wpm</dt>
					<dd>{wpm ?? "–"}</dd>
				</div>
				<div>
					<dt>acc</dt>
					<dd>{acc === null ? "–" : `${acc}%`}</dd>
				</div>
			</dl>
			<div
				className="track"
				role="progressbar"
				aria-label="Test progress"
				aria-valuenow={Math.round(pct)}
				aria-valuemin={0}
				aria-valuemax={100}
			>
				<span className="track-line" />
				<span className="track-fill" style={{ width: `${pct}%` }} />
				<span className="track-dot" style={{ left: `${pct}%` }} />
				<span className="track-flag" />
			</div>
			<button
				type="button"
				className="icon"
				aria-label="Restart test"
				title="Restart (Esc)"
				onClick={onRestart}
			>
				<svg viewBox="0 0 24 24" width="16" height="16" role="img">
					<title>Restart</title>
					<path
						d="M3 12a9 9 0 1 0 3-6.7M3 3v6h6"
						fill="none"
						stroke="currentColor"
						strokeWidth="2"
						strokeLinecap="round"
						strokeLinejoin="round"
					/>
				</svg>
			</button>
		</div>
	);
}

function Result({
	finished,
	onNext,
	onRetry,
	onDrill,
}: {
	finished: Finished;
	onNext: () => void;
	onRetry: () => void;
	onDrill: (keys: string[]) => void;
}) {
	const m = finished.metrics;
	const secs = m.durationMs / 1000;
	const watch = m.worstKeys.slice(0, 3);
	const tooShort = m.chars.keystrokes < 5;
	return (
		<section className="card result" aria-label="Your result">
			<div className="result-top">
				<div className="speed">
					<span className="wpm">{Math.round(m.wpm)}</span>
					<span className="unit">wpm</span>
				</div>
				<p className="what">
					{describe(finished.prefs)},{" "}
					{languageInfo(finished.prefs.language).name}
				</p>
			</div>
			<dl className="facts">
				<div>
					<dt>accuracy</dt>
					<dd>{Math.round(m.accuracy)}%</dd>
				</div>
				<div>
					<dt>raw</dt>
					<dd>{Math.round(m.rawWpm)}</dd>
				</div>
				<div>
					<dt>consistency</dt>
					<dd>{Math.round(m.consistency)}%</dd>
				</div>
				<div>
					<dt>time</dt>
					<dd>
						{secs < 60
							? `${secs.toFixed(1)}s`
							: `${Math.floor(secs / 60)}m ${Math.round(secs % 60)}s`}
					</dd>
				</div>
			</dl>
			{watch.length > 0 && (
				<div className="watch">
					<p>Keys to watch</p>
					<ul>
						{watch.map((k) => (
							<li key={k.key}>
								<kbd>{k.key}</kbd>
								<span>
									{k.misses} of {k.attempts} missed
								</span>
							</li>
						))}
					</ul>
					<button
						type="button"
						className="ghost small"
						onClick={() => onDrill(watch.map((k) => k.key))}
					>
						Practise these keys
					</button>
				</div>
			)}
			<p className="saved">
				{tooShort
					? "Too short to save."
					: "Saved. It also tunes Adaptive and Drills."}
			</p>
			<div className="actions">
				<button type="button" className="primary" onClick={onNext}>
					Next test <span className="hint-key">⏎</span>
				</button>
				<button type="button" className="ghost" onClick={onRetry}>
					Retry
				</button>
			</div>
		</section>
	);
}

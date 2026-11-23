"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import {
	appendWords,
	backspace,
	createEngine,
	deleteWord,
	type EngineState,
	typeChar,
} from "../engine/typing-engine";

type Action =
	| { type: "load"; text: string[]; strict: boolean }
	| { type: "append"; text: string[] }
	| { type: "char"; char: string; now: number; code?: string }
	| { type: "deleteWord"; now: number }
	| { type: "backspace"; now: number };

function reducer(state: EngineState, action: Action): EngineState {
	switch (action.type) {
		case "load":
			return createEngine(action.text, { strict: action.strict });
		case "append":
			return appendWords(state, action.text);
		case "char":
			return typeChar(state, action.char, action.now, action.code);
		case "deleteWord":
			return deleteWord(state, action.now);
		case "backspace":
			return backspace(state, action.now);
	}
}

/** How many words ahead of the caret to keep loaded when `loadMore` is set. */
const REFILL_THRESHOLD = 40;

type Options = {
	/** Loads the initial text. Re-run whenever `resetKey` changes. */
	loadText: () => Promise<string[]> | string[];
	/** Optional: endless text (time mode). Called when the caret nears the end. */
	loadMore?: () => Promise<string[]> | string[];
	resetKey: string;
	/** Stop on errors: the caret waits for the right key (races). */
	strict?: boolean;
};

export function useTypingSession({
	loadText,
	loadMore,
	resetKey,
	strict = false,
}: Options) {
	const [state, dispatch] = useReducer(reducer, createEngine([]));
	const [ready, setReady] = useState(false);
	const [generation, setGeneration] = useState(0);
	const loadTextRef = useRef(loadText);
	const loadMoreRef = useRef(loadMore);
	const refilling = useRef(false);
	/** Text to use for the next load instead of `loadText` (retry, drills). */
	const nextText = useRef<Promise<string[]> | string[] | null>(null);
	loadTextRef.current = loadText;
	loadMoreRef.current = loadMore;

	const session = useRef(0);

	// biome-ignore lint/correctness/useExhaustiveDependencies: resetKey and generation intentionally trigger reloads
	useEffect(() => {
		let cancelled = false;
		session.current += 1;
		refilling.current = false;
		setReady(false);
		const source = nextText.current ?? loadTextRef.current();
		nextText.current = null;
		Promise.resolve(source).then((text) => {
			if (cancelled) return;
			dispatch({ type: "load", text, strict });
			setReady(true);
		});
		return () => {
			cancelled = true;
		};
	}, [resetKey, generation, strict]);

	useEffect(() => {
		const more = loadMoreRef.current;
		if (!ready || !more || refilling.current) return;
		if (state.words.length - state.wordIndex > REFILL_THRESHOLD * 2) return;
		refilling.current = true;
		const forSession = session.current;
		Promise.resolve(more()).then((text) => {
			if (forSession !== session.current) return;
			dispatch({ type: "append", text });
			refilling.current = false;
		});
	}, [ready, state.wordIndex, state.words.length]);

	const type = useCallback((char: string, code?: string) => {
		dispatch({ type: "char", char, now: Date.now(), code });
	}, []);
	const eraseWord = useCallback(
		() => dispatch({ type: "deleteWord", now: Date.now() }),
		[],
	);
	const erase = useCallback(
		() => dispatch({ type: "backspace", now: Date.now() }),
		[],
	);
	/** New test; pass a text (or a promise of one) to use it instead of a fresh one. */
	const restart = useCallback((text?: Promise<string[]> | string[]) => {
		nextText.current = text ?? null;
		setGeneration((g) => g + 1);
	}, []);

	return {
		state,
		ready,
		type,
		backspace: erase,
		deleteWord: eraseWord,
		restart,
	};
}

/** Seconds remaining for a timed test, ticking while it runs. */
export function useCountdown(
	startedAt: number | null,
	limitSeconds: number | null,
	stopped: boolean,
) {
	const [now, setNow] = useState(() => Date.now());

	useEffect(() => {
		if (startedAt === null || limitSeconds === null || stopped) return;
		const id = setInterval(() => setNow(Date.now()), 100);
		return () => clearInterval(id);
	}, [startedAt, limitSeconds, stopped]);

	if (limitSeconds === null) return null;
	if (startedAt === null) return limitSeconds;
	const elapsed = Math.max(0, now - startedAt) / 1000;
	return Math.min(limitSeconds, Math.max(0, Math.ceil(limitSeconds - elapsed)));
}

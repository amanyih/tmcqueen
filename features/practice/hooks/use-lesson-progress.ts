"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useRef } from "react";
import { get, put } from "@/lib/api-client";
import { type LessonState, newLesson } from "../engine/lessons";

const KEY = (language: string) => `keys-lesson-${language}`;

function readLocal(language: string): LessonState | null {
	try {
		const raw = window.localStorage.getItem(KEY(language));
		return raw ? (JSON.parse(raw) as LessonState) : null;
	} catch {
		return null;
	}
}

function writeLocal(language: string, state: LessonState) {
	try {
		window.localStorage.setItem(KEY(language), JSON.stringify(state));
	} catch {
		// storage blocked
	}
}

type ServerLesson = {
	unlocked: number | null;
	keys: LessonState["keys"];
};

/**
 * Lesson progress per language: on the account when signed in (a guest's
 * progress is carried over the first time), otherwise in this browser.
 */
export function useLessonProgress(language: string, signedIn: boolean) {
	const queryClient = useQueryClient();
	const server = useQuery({
		queryKey: ["me", "lessons", language],
		queryFn: () => get<ServerLesson>(`/stats/me/lessons?language=${language}`),
		enabled: signedIn,
	});

	const current = useRef<LessonState>(newLesson());
	const resolve = (): LessonState => {
		if (signedIn && server.data?.unlocked) {
			return { unlocked: server.data.unlocked, keys: server.data.keys };
		}
		if (typeof window === "undefined") return newLesson();
		return readLocal(language) ?? newLesson();
	};
	current.current = resolve();

	const save = useCallback(
		async (state: LessonState) => {
			current.current = state;
			writeLocal(language, state);
			if (!signedIn) return;
			queryClient.setQueryData(["me", "lessons", language], state);
			try {
				await put("/stats/me/lessons", { language, ...state });
			} catch {
				// kept locally; retried with the next lesson
			}
		},
		[language, queryClient, signedIn],
	);

	// First lesson on the account: carry over progress made as a guest.
	useEffect(() => {
		if (!signedIn || !server.data || server.data.unlocked) return;
		const local = readLocal(language);
		if (local && local.unlocked > newLesson().unlocked) void save(local);
	}, [language, save, server.data, signedIn]);

	const get_ = useCallback(() => current.current, []);
	return {
		state: current.current,
		getState: get_,
		save,
		ready: !signedIn || !server.isLoading,
	};
}

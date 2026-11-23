"use client";

import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useRef } from "react";
import { get } from "@/lib/api-client";
import { buildModel, type SmartModel } from "../engine/smart-words";
import { mergeMaps, type StatMap } from "../lib/key-stat-maps";
import { type LocalStats, readLocalStats } from "../lib/local-key-stats";

type Row = {
	key: string;
	attempts: number;
	misses: number;
	latencySum: number;
	latencyCount: number;
};

const toMap = (rows: Row[]): StatMap =>
	Object.fromEntries(
		rows.map((r) => [
			r.key,
			[r.attempts, r.misses, r.latencySum, r.latencyCount],
		]),
	);

/**
 * The typist's key and letter-pair history in a language, as an adaptive model.
 * Signed in: the account's totals plus this session's tests that haven't
 * reached the server yet. Guests: what's stored in this browser.
 */
export function useSmartModel(language: string, signedIn: boolean) {
	const server = useQuery({
		queryKey: ["me", "keystats", language],
		queryFn: async (): Promise<LocalStats> => {
			const [keys, bigrams] = await Promise.all([
				get<Row[]>(`/stats/me/keys?language=${language}`),
				get<Row[]>(`/stats/me/bigrams?language=${language}&limit=500`),
			]);
			return { keyStats: toMap(keys), bigramStats: toMap(bigrams) };
		},
		enabled: signedIn,
		staleTime: 60_000,
	});

	// Tests finished since the server data was fetched.
	const pending = useRef<LocalStats>({ keyStats: {}, bigramStats: {} });
	// biome-ignore lint/correctness/useExhaustiveDependencies: fresh server data already includes them
	useEffect(() => {
		pending.current = { keyStats: {}, bigramStats: {} };
	}, [server.dataUpdatedAt, language]);

	const serverData = useRef(server.data);
	serverData.current = server.data;
	const signedInRef = useRef(signedIn);
	signedInRef.current = signedIn;

	const getModel = useCallback((): SmartModel => {
		const base = signedInRef.current
			? (serverData.current ?? { keyStats: {}, bigramStats: {} })
			: readLocalStats(language);
		return buildModel(
			mergeMaps(base.keyStats, pending.current.keyStats),
			mergeMaps(base.bigramStats, pending.current.bigramStats),
		);
	}, [language]);

	/** Count a just-finished test right away (signed-in users). */
	const record = useCallback((stats: LocalStats) => {
		pending.current = {
			keyStats: mergeMaps(pending.current.keyStats, stats.keyStats),
			bigramStats: mergeMaps(pending.current.bigramStats, stats.bigramStats),
		};
	}, []);

	return { getModel, record, loading: signedIn && server.isLoading };
}

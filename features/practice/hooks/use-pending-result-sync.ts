"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import { localDailyDays } from "@/features/practice/lib/daily-streak";
import {
	clearLocalStats,
	localStatLanguages,
	readLocalStats,
} from "@/features/practice/lib/local-key-stats";
import {
	clearPendingResult,
	peekPendingResult,
} from "@/features/practice/lib/pending-result";
import { submitResult } from "@/features/practice/lib/submit-result";
import { post } from "@/lib/api-client";

/**
 * Once the user is signed in (and Hudson knows them), saves the test they
 * finished as a guest. `attemptId` makes a replay harmless.
 */
export function usePendingResultSync(userId: string | null) {
	const queryClient = useQueryClient();
	const syncing = useRef(false);

	// The daily streak played on this device joins the account (every
	// device then shares one streak). Merging is idempotent.
	useEffect(() => {
		if (!userId) return;
		const dates = localDailyDays();
		if (!dates.length) return;
		void post("/daily/streak/merge", { dates })
			.then(() => queryClient.invalidateQueries({ queryKey: ["daily"] }))
			.catch(() => undefined);
	}, [userId, queryClient]);

	// Key stats typed as a guest join the account once, then are cleared.
	useEffect(() => {
		if (!userId) return;
		for (const language of localStatLanguages()) {
			const stats = readLocalStats(language);
			if (!Object.keys(stats.keyStats).length) {
				clearLocalStats(language);
				continue;
			}
			void post("/stats/me/merge", { language, ...stats })
				.then(() => clearLocalStats(language))
				.catch(() => undefined);
		}
	}, [userId]);

	useEffect(() => {
		if (!userId || syncing.current) return;
		const pending = peekPendingResult();
		if (!pending) return;
		syncing.current = true;
		submitResult(pending, { quiet: true })
			.then((status) => {
				if (status === "saved") {
					clearPendingResult();
					toast.success("Your last test was saved to your profile");
					void queryClient.invalidateQueries({ queryKey: ["me"] });
				}
				// It will never save; stop retrying it on every visit.
				if (status === "rejected") clearPendingResult();
			})
			.finally(() => {
				syncing.current = false;
			});
	}, [userId, queryClient]);
}

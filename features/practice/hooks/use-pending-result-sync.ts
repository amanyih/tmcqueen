"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { toast } from "sonner";
import {
	clearPendingResult,
	peekPendingResult,
} from "@/features/practice/lib/pending-result";
import { submitResult } from "@/features/practice/lib/submit-result";

/**
 * Once the user is signed in (and Hudson knows them), saves the test they
 * finished as a guest. `attemptId` makes a replay harmless.
 */
export function usePendingResultSync(userId: string | null) {
	const queryClient = useQueryClient();
	const syncing = useRef(false);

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
			})
			.finally(() => {
				syncing.current = false;
			});
	}, [userId, queryClient]);
}

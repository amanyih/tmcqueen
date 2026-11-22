"use client";

import { useQuery } from "@tanstack/react-query";
import { get } from "@/lib/api-client";

export type Today = { tests: number; ms: number; streak: number };

/** Today's practice and the current daily streak (signed-in users). */
export function useToday(signedIn: boolean) {
	return useQuery({
		queryKey: ["me", "today"],
		queryFn: () => get<Today>("/stats/me/today"),
		enabled: signedIn,
	});
}

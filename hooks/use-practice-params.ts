"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef } from "react";
import {
	mergePracticeParams,
	type PracticeParams,
	parsePracticeParams,
	serializePracticeParams,
} from "@/features/practice/search-params";

/** Practice settings stored in the URL, updated with a single navigation. */
export function usePracticeParams() {
	const searchParams = useSearchParams();
	const router = useRouter();
	const pathname = usePathname();

	const params = useMemo(
		() => parsePracticeParams(searchParams),
		[searchParams],
	);

	// Quick successive updates must build on each other, not on a URL that
	// hasn't been committed yet.
	const latest = useRef(params);
	useEffect(() => {
		latest.current = params;
	}, [params]);

	const setParams = useCallback(
		(update: Partial<PracticeParams>) => {
			const next = mergePracticeParams(latest.current, update);
			latest.current = next;
			const query = serializePracticeParams(next);
			router.replace(query ? `${pathname}?${query}` : pathname, {
				scroll: false,
			});
		},
		[pathname, router],
	);

	return [params, setParams] as const;
}

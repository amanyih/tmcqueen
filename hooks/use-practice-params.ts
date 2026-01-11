"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import { practiceDefaults } from "@/features/practice/search-params";

export function usePracticeParam<K extends keyof typeof practiceDefaults>(
	key: K,
) {
	const searchParams = useSearchParams();
	const router = useRouter();
	const pathname = usePathname();

	const paramValue = searchParams.get(key);

	// Parse values based on key type in defaults
	let value: (typeof practiceDefaults)[K];

	if (key === "subMode") {
		value = (
			paramValue ? Number.parseInt(paramValue, 10) : practiceDefaults.subMode
		) as any;
	} else if (key === "punctuation" || key === "numbers") {
		value = (
			paramValue === "true"
				? true
				: paramValue === "false"
					? false
					: practiceDefaults[key]
		) as any;
	} else {
		value = (paramValue ?? practiceDefaults.mode) as any;
		// fallback for string types
		if (key === "language" && !paramValue)
			value = practiceDefaults.language as any;
		if (key === "mode" && !paramValue) value = practiceDefaults.mode as any;
	}

	const setValue = useCallback(
		(
			newValue:
				| (typeof practiceDefaults)[K]
				| null
				| ((
						prev: (typeof practiceDefaults)[K],
				  ) => (typeof practiceDefaults)[K] | null),
		) => {
			const current = new URLSearchParams(Array.from(searchParams.entries()));

			// Handle function updates
			let resolvedValue: any;
			if (typeof newValue === "function") {
				resolvedValue = (newValue as any)(value);
			} else {
				resolvedValue = newValue;
			}

			if (resolvedValue === null || resolvedValue === practiceDefaults[key]) {
				current.delete(key);
			} else {
				current.set(key, String(resolvedValue));
			}

			const search = current.toString();
			const query = search ? `?${search}` : "";

			router.push(`${pathname}${query}`);
		},
		[key, searchParams, pathname, router, value],
	);

	return [value, setValue] as const;
}

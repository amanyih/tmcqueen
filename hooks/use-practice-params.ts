"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";
import {
	type PracticeParams,
	practiceDefaults,
} from "@/features/practice/search-params";

const supportedModes = new Set<PracticeParams["mode"]>(["time", "words"]);
const supportedLanguages = new Set<PracticeParams["language"]>([
	"english",
	"amharic",
]);
const supportedSubModes = new Set<PracticeParams["subMode"]>([
	15, 25, 30, 50, 60, 100,
]);

function parsePracticeParam<K extends keyof PracticeParams>(
	key: K,
	paramValue: string | null,
): PracticeParams[K] {
	if (key === "subMode") {
		const parsed = paramValue ? Number.parseInt(paramValue, 10) : NaN;
		return (
			supportedSubModes.has(parsed as PracticeParams["subMode"])
				? parsed
				: practiceDefaults.subMode
		) as PracticeParams[K];
	}

	if (key === "punctuation" || key === "numbers") {
		if (paramValue === "true") {
			return true as PracticeParams[K];
		}
		if (paramValue === "false") {
			return false as PracticeParams[K];
		}
		return practiceDefaults[key];
	}

	if (key === "language") {
		return (
			supportedLanguages.has(paramValue as PracticeParams["language"])
				? paramValue
				: practiceDefaults.language
		) as PracticeParams[K];
	}

	if (key === "mode") {
		return (
			supportedModes.has(paramValue as PracticeParams["mode"])
				? paramValue
				: practiceDefaults.mode
		) as PracticeParams[K];
	}

	return practiceDefaults[key];
}

export function usePracticeParam<K extends keyof PracticeParams>(key: K) {
	const searchParams = useSearchParams();
	const router = useRouter();
	const pathname = usePathname();

	const paramValue = searchParams.get(key);
	const value = parsePracticeParam(key, paramValue);

	const setValue = useCallback(
		(
			newValue:
				| PracticeParams[K]
				| null
				| ((prev: PracticeParams[K]) => PracticeParams[K] | null),
		) => {
			const current = new URLSearchParams(Array.from(searchParams.entries()));

			const resolvedValue =
				typeof newValue === "function" ? newValue(value) : newValue;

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

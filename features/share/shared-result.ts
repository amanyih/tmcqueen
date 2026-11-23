import type { ResultDetail } from "@/features/profile/lib/metrics-from-result";
import { hudsonServerUrl } from "@/lib/urls";
import { downsample, type SharedTest } from "./test-share";

/** A result its owner shared, as GET /result/:id/public returns it. */
export type SharedResult = ResultDetail & {
	/** Their best for this test (so far). */
	best: boolean;
	by: {
		displayName: string;
		username: string | null;
		avatar: string;
		guest: boolean;
	};
};

/** The shared result, or null if it doesn't exist or isn't shared. */
export async function fetchSharedResult(
	id: string,
): Promise<SharedResult | null> {
	if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
	try {
		const res = await fetch(`${hudsonServerUrl()}/result/${id}/public`, {
			cache: "no-store",
		});
		if (!res.ok) return null;
		return ((await res.json()) as { data: SharedResult }).data;
	} catch {
		return null;
	}
}

/** The keys missed most (at least once), worst first. */
export function weakKeys(r: ResultDetail, n = 5) {
	return Object.entries(r.keyStats ?? {})
		.filter(([key, [attempts, misses]]) => key.trim() && attempts && misses)
		.sort(([, a], [, b]) => b[1] / b[0] - a[1] / a[0] || b[1] - a[1])
		.slice(0, n)
		.map(([key]) => key);
}

/** The card's data, from the saved result rather than a hand-made link. */
export function sharedTestFrom(r: SharedResult): SharedTest {
	return {
		wpm: Math.round(r.wpm),
		accuracy: Math.round(r.accuracy),
		raw: Math.round(r.rawWpm),
		consistency: Math.round(r.consistency) || undefined,
		mode: r.mode === "TIME" ? "time" : "words",
		subMode: r.submode,
		language: r.testLanguage,
		punctuation: r.punctuation,
		numbers: r.numbers,
		name: r.by.displayName,
		burst: Math.round(r.burst) || undefined,
		seconds: Math.round(r.duration / 1000) || undefined,
		chars: r.charStats
			? {
					correct: r.charStats.correct,
					incorrect: r.charStats.incorrect,
					fixed: r.charStats.corrected,
				}
			: undefined,
		series: r.wpmSeries.length > 1 ? downsample(r.wpmSeries) : undefined,
		weakKeys: weakKeys(r),
		best: r.best,
	};
}

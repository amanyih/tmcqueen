/**
 * The daily streak kept on this device, for everyone (no account needed).
 * Signing in merges it into the account so every device shares one streak.
 * Same rules as the server (hudson src/daily/streak.ts): a streak lives
 * through the day after the last play.
 */
const KEY = "keys:daily-days";
const DAY_MS = 24 * 60 * 60 * 1000;

export type Streak = {
	current: number;
	best: number;
	playedToday: boolean;
};

export const utcToday = () => new Date().toISOString().slice(0, 10);

export function localDailyDays(): string[] {
	try {
		const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
		return Array.isArray(raw)
			? raw.filter((d): d is string => typeof d === "string")
			: [];
	} catch {
		return [];
	}
}

/** Remembers that the daily for `date` was played on this device. */
export function recordLocalDay(date: string) {
	const days = new Set(localDailyDays());
	days.add(date);
	try {
		localStorage.setItem(KEY, JSON.stringify([...days].sort().slice(-400)));
	} catch {
		// storage unavailable
	}
	window.dispatchEvent(new CustomEvent("keys:daily-played"));
}

const dayNumber = (date: string) =>
	Math.round(new Date(`${date}T00:00:00.000Z`).getTime() / DAY_MS);

export function streakOf(dates: string[], today = utcToday()): Streak {
	const days = [...new Set(dates)]
		.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
		.map(dayNumber)
		.sort((a, b) => a - b);
	let best = 0;
	let run = 0;
	let previous: number | undefined;
	for (const day of days) {
		run = previous !== undefined && day === previous + 1 ? run + 1 : 1;
		best = Math.max(best, run);
		previous = day;
	}
	const last = days.at(-1);
	const now = dayNumber(today);
	return {
		current: last !== undefined && now - last <= 1 ? run : 0,
		best,
		playedToday: last === now,
	};
}

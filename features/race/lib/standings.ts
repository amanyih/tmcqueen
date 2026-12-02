import type { RaceParticipant, RaceProgressEvent } from "../types";

export type Standing = {
	racer: RaceParticipant;
	/** Characters typed. */
	position: number;
	/** 0–100 through the text. */
	percent: number;
	wpm: number;
	finished: boolean;
	/** Live race position: finishers by finishing order, then by progress. */
	rank: number;
};

export function standings(
	participants: RaceParticipant[],
	progress: Record<string, RaceProgressEvent>,
	textLength: number,
): Standing[] {
	return participants
		.map((racer) => {
			const live = progress[racer.id];
			const position = racer.finished
				? textLength
				: (live?.position ?? racer.position);
			return {
				racer,
				position,
				percent: textLength ? Math.min(100, (position / textLength) * 100) : 0,
				wpm: live?.wpm ?? racer.wpm,
				finished: racer.finished,
			};
		})
		.sort(
			(a, b) =>
				(a.racer.place ?? Number.POSITIVE_INFINITY) -
					(b.racer.place ?? Number.POSITIVE_INFINITY) ||
				b.position - a.position ||
				a.racer.displayName.localeCompare(b.racer.displayName),
		)
		.map((row, index) => ({ ...row, rank: index + 1 }));
}

/** Characters between you and the leader (or your lead over 2nd place). */
export function gapToLeader(rows: Standing[], meId: string | undefined) {
	const index = rows.findIndex((r) => r.racer.id === meId);
	if (index === -1 || rows.length < 2) return null;
	if (index === 0) {
		return { leading: true, chars: rows[0].position - rows[1].position };
	}
	return { leading: false, chars: rows[0].position - rows[index].position };
}

export function ordinal(n: number) {
	const mod100 = n % 100;
	if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
	return `${n}${({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th"}`;
}

/** Most racers on one grid (mirrors hudson's MAX_RACERS). */
export const MAX_RACERS = 50;
/** Quick races fill up to this many racers with ghosts (as the server). */
export const QUICK_RACE_SIZE = 3;
/** Up to this many racers, everyone gets a full lane. */
export const FULL_LANES = 8;

/**
 * Who gets a full lane in a big race: the top five, you and the racers
 * either side of you, in race order. Small races keep everyone.
 */
export function focusRows(
	rows: Standing[],
	meId: string | undefined,
	max = FULL_LANES,
): Standing[] {
	if (rows.length <= max) return rows;
	const keep = new Set<number>([0, 1, 2, 3, 4]);
	const mine = rows.findIndex((r) => r.racer.id === meId);
	if (mine >= 0) for (const i of [mine - 1, mine, mine + 1]) keep.add(i);
	return rows.filter((_, i) => keep.has(i)).slice(0, max);
}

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

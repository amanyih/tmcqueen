import type { GrandPrixStatus } from "@/features/race/components/grand-prix-card";
import type {
	RaceListItem,
	RaceMessage,
	RaceParticipant,
	RaceProfile,
	RaceResultEntry,
	RaceState,
} from "@/features/race/types";
import { ADA, GRACE, LINUS, racer } from "./people";

export const RACE_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
export const REMATCH_ID = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";

export const RACE_TEXT =
	"keep your eyes on the road and your hands upon the wheel";

export const ME = racer(ADA, { bestWpm: 92, xp: 2450, races: 31, wins: 9 });
export const GRACE_RACER = racer(GRACE, { bestWpm: 101, xp: 3100 });
export const LINUS_RACER = racer(LINUS, { bestWpm: 74, xp: 900 });

/** Someone on the grid (defaults: connected, at the start line). */
export function participant(
	who: RaceProfile,
	overrides: Partial<RaceParticipant> = {},
): RaceParticipant {
	return {
		...who,
		place: null,
		position: 0,
		wpm: 0,
		finished: false,
		connected: true,
		...overrides,
	};
}

/** A race snapshot; defaults to Grace's open lobby with Grace waiting. */
export function raceState(overrides: Partial<RaceState> = {}): RaceState {
	return {
		id: RACE_ID,
		name: "Copper Grand Prix",
		description: null,
		status: "WAITING",
		subMode: 12,
		language: "english",
		hasNumbers: false,
		hasPunctuation: false,
		isPublic: true,
		winRule: "SCORE",
		minAccuracy: 90,
		template: null,
		text: "",
		host: GRACE_RACER,
		participants: [participant(GRACE_RACER)],
		invitedUsers: [],
		startTime: null,
		endsAt: null,
		serverTime: new Date().toISOString(),
		results: [],
		rematchId: null,
		quick: false,
		quickStartAt: null,
		createdAt: new Date(Date.now() - 60_000).toISOString(),
		...overrides,
	};
}

/** A finished entry on the results board. */
export function result(
	who: RaceProfile,
	rank: number,
	overrides: Partial<RaceResultEntry> = {},
): RaceResultEntry {
	const wpm = overrides.wpm ?? 100 - rank * 10;
	const accuracy = overrides.accuracy ?? 98;
	return {
		userId: who.id,
		username: who.username,
		displayName: who.displayName,
		avatar: "",
		rank,
		wpm,
		accuracy,
		completionTime: 9000 + rank * 1500,
		isWinner: rank === 1,
		score: Math.round(wpm * (accuracy / 100) ** 2 * 10) / 10,
		mistakes: rank,
		...overrides,
	};
}

/** A row of GET /race (the lobby list). */
export function raceListItem(
	overrides: Partial<RaceListItem> = {},
): RaceListItem {
	return {
		id: RACE_ID,
		name: "Copper Grand Prix",
		description: null,
		status: "WAITING",
		subMode: 25,
		language: "english",
		isPublic: true,
		hasNumbers: false,
		hasPunctuation: false,
		winRule: "SCORE",
		minAccuracy: 90,
		template: null,
		host: GRACE_RACER,
		participantCount: 2,
		gridWpm: 88,
		racers: [GRACE_RACER, LINUS_RACER],
		createdAt: new Date(Date.now() - 120_000).toISOString(),
		...overrides,
	};
}

export const raceList = (): RaceListItem[] => [
	raceListItem(),
	raceListItem({
		id: "aaaaaaaa-aaaa-4aaa-8aaa-000000000002",
		name: "Desert Showdown",
		status: "RUNNING",
		subMode: 50,
		language: "spanish",
		winRule: "FIRST_PAST_POST",
		host: LINUS_RACER,
		racers: [LINUS_RACER],
		participantCount: 1,
		gridWpm: 74,
	}),
];

export function chatMessage(
	content: string,
	from: { id: string; displayName: string } = GRACE,
	n = 1,
): RaceMessage {
	return {
		id: `m0000000-0000-4000-8000-00000000000${n}`,
		content,
		senderId: from.id,
		displayName: from.displayName,
		createdAt: new Date().toISOString(),
	};
}

/** GET /grand-prix: an upcoming one (lobby opens in 2h) by default. */
export function grandPrix(
	overrides: Partial<GrandPrixStatus> = {},
): GrandPrixStatus {
	const startsAt = new Date(Date.now() + 2 * 3600_000 + 15 * 60_000);
	startsAt.setUTCSeconds(0, 0);
	return {
		date: startsAt.toISOString().slice(0, 10),
		name: "Grand Prix · 17 Dec",
		opensAt: new Date(startsAt.getTime() - 15 * 60_000).toISOString(),
		startsAt: startsAt.toISOString(),
		state: "upcoming",
		raceId: null,
		racers: 0,
		signups: 6,
		reminded: false,
		joined: false,
		last: {
			raceId: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
			date: "2026-12-16",
			wpm: 118.4,
			username: GRACE.username,
			displayName: GRACE.displayName,
			avatar: "",
		},
		...overrides,
	};
}

/** A Grand Prix whose lobby is open, starting in `minutes`. */
export function openGrandPrix(
	minutes = 9,
	overrides: Partial<GrandPrixStatus> = {},
): GrandPrixStatus {
	const startsAt = new Date(Date.now() + minutes * 60_000);
	return grandPrix({
		opensAt: new Date(startsAt.getTime() - 15 * 60_000).toISOString(),
		startsAt: startsAt.toISOString(),
		state: "open",
		raceId: RACE_ID,
		racers: 3,
		...overrides,
	});
}

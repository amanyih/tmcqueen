import type { RaceProfile } from "@/features/race/types";

/** The people who appear across fixtures; ids are stable so tests can link. */
export const ADA = {
	id: "11111111-1111-4111-8111-111111111111",
	authId: "ada-auth-id-000000000000000001",
	username: "ada_lovelace",
	displayName: "Ada Lovelace",
	email: "ada@example.test",
} as const;

export const GRACE = {
	id: "22222222-2222-4222-8222-222222222222",
	username: "grace_hopper",
	displayName: "Grace Hopper",
} as const;

export const LINUS = {
	id: "33333333-3333-4333-8333-333333333333",
	username: "linus_t",
	displayName: "Linus Torvalds",
} as const;

export const MARGARET = {
	id: "44444444-4444-4444-8444-444444444444",
	username: "margaret_h",
	displayName: "Margaret Hamilton",
} as const;

/** A person as races show them. */
export function racer(
	who: { id: string; username: string; displayName: string },
	overrides: Partial<RaceProfile> = {},
): RaceProfile {
	return {
		id: who.id,
		username: who.username,
		displayName: who.displayName,
		avatar: "",
		bestWpm: 80,
		xp: 1200,
		races: 12,
		wins: 3,
		guest: false,
		...overrides,
	};
}

/** ISO time `minutes` from now (negative: in the past). */
export const minutesFromNow = (minutes: number) =>
	new Date(Date.now() + minutes * 60_000).toISOString();

/** Today's UTC date, YYYY-MM-DD (hudson's day boundaries are UTC). */
export const utcDay = (offsetDays = 0) =>
	new Date(Date.now() + offsetDays * 86_400_000).toISOString().slice(0, 10);

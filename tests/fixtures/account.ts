import type { Profile } from "@/features/profile/types";
import { ADA } from "./people";

/** The accounts a test can run as (see `test.use({ account })`). */
export type AccountKind =
	/** No session at all. */
	| "visitor"
	/** Signed in, verified, with history: the usual signed-in user. */
	| "member"
	/** Signed in but the email isn't confirmed yet. */
	| "unverified"
	/** Just signed up: no tests taken, walkthrough not done. */
	| "newcomer"
	/** An admin (ADMIN_EMAILS on hudson). */
	| "admin"
	/** An anonymous Better Auth session (a guest racing from a link). */
	| "guest";

/** What GET /api/auth/get-session returns for a signed-in account. */
export function authSession(kind: Exclude<AccountKind, "visitor">) {
	const now = new Date();
	const guest = kind === "guest";
	return {
		session: {
			id: "session-id-0000000000000000001",
			token: "session-token-0000000000000001",
			userId: ADA.authId,
			expiresAt: new Date(now.getTime() + 7 * 86_400_000).toISOString(),
			createdAt: now.toISOString(),
			updatedAt: now.toISOString(),
			ipAddress: "127.0.0.1",
			userAgent: "playwright",
		},
		user: {
			id: ADA.authId,
			name: guest ? "Guest 4821" : ADA.displayName,
			email: guest ? "temp-4821@guest.keys" : ADA.email,
			emailVerified: kind !== "unverified" && !guest,
			image: null,
			twoFactorEnabled: false,
			isAnonymous: guest,
			createdAt: "2026-09-01T10:00:00.000Z",
			updatedAt: "2026-12-01T10:00:00.000Z",
		},
	};
}

export type Badge = Profile["UserAchievement"][number]["Badge"] & {
	sort: number;
};

export const BADGES: Badge[] = [
	{
		id: "b0000000-0000-4000-8000-000000000001",
		key: "practice_30_wpm",
		name: "Rolling",
		description: "Reach 30 WPM on a practice test.",
		icon: "gauge",
		xp: 25,
		type: "WPM",
		sort: 0,
	},
	{
		id: "b0000000-0000-4000-8000-000000000002",
		key: "practice_40_wpm",
		name: "Cruising",
		description: "Reach 40 WPM on a practice test.",
		icon: "gauge",
		xp: 50,
		type: "WPM",
		sort: 1,
	},
	{
		id: "b0000000-0000-4000-8000-000000000005",
		key: "practice_70_wpm",
		name: "Overtaker",
		description: "Reach 70 WPM on a practice test.",
		icon: "zap",
		xp: 150,
		type: "WPM",
		sort: 4,
	},
	{
		id: "b0000000-0000-4000-8000-000000000006",
		key: "practice_100_wpm",
		name: "Supersonic",
		description: "Reach 100 WPM on a practice test.",
		icon: "rocket",
		xp: 400,
		type: "WPM",
		sort: 5,
	},
	{
		id: "b0000000-0000-4000-8000-000000000013",
		key: "practice_95_accuracy",
		name: "Accuracy Master",
		description: "Finish a practice test with at least 95% accuracy.",
		icon: "target",
		xp: 100,
		type: "ACCURACY",
		sort: 12,
	},
	{
		id: "b0000000-0000-4000-8000-000000000019",
		key: "practice_1_test",
		name: "First Lap",
		description: "Complete your first practice test.",
		icon: "flag",
		xp: 25,
		type: "TESTS",
		sort: 18,
	},
	{
		id: "b0000000-0000-4000-8000-000000000020",
		key: "practice_100_tests",
		name: "Centurion",
		description: "Complete 100 practice tests.",
		icon: "medal",
		xp: 300,
		type: "TESTS",
		sort: 19,
	},
];

const badge = (key: string) => {
	const b = BADGES.find((x) => x.key === key);
	if (!b) throw new Error(`No badge ${key}`);
	return b;
};

const earned = (key: string, createdAt: string, n: number) => ({
	id: `a0000000-0000-4000-8000-00000000000${n}`,
	userId: ADA.id,
	badgeId: badge(key).id,
	createdAt,
	Badge: badge(key),
});

/** GET /user/me for each kind of account. */
export function userMe(kind: Exclude<AccountKind, "visitor">) {
	const fresh = kind === "newcomer";
	const guest = kind === "guest";
	return {
		id: ADA.id,
		email: guest ? "temp-4821@guest.keys" : ADA.email,
		username: guest ? "swift_otter_4821" : ADA.username,
		createdAt: "2026-09-01T10:00:00.000Z",
		updatedAt: "2026-12-01T10:00:00.000Z",
		provider: "better-auth",
		verified: kind !== "unverified" && !guest,
		isPremium: false,
		isGuest: guest,
		mutedNotifications: [] as string[],
		allowGhost: true,
		tourDoneAt: fresh ? null : "2026-09-01T10:05:00.000Z",
		twoFactor: false,
		raceRating: fresh || guest ? 1000 : 1184,
		ratedRaces: fresh || guest ? 0 : 31,
		peakRating: fresh || guest ? 1000 : 1212,
		Config: {
			id: "c0000000-0000-4000-8000-000000000001",
			theme: "SYSTEM",
			words: 25,
			time: 30,
			mode: "TIME",
			userId: ADA.id,
		},
		UserData: {
			xp: fresh || guest ? 0 : 2450,
			bio: fresh || guest ? "" : "Analytical engine enthusiast.",
			timeSpent: fresh || guest ? 0 : 5_400_000,
			avatar: "",
			displayName: guest ? "Guest 4821" : ADA.displayName,
			personalBest: fresh || guest ? 0 : 92,
			completedTests: fresh || guest ? 0 : 148,
		},
		UserAchievement:
			fresh || guest
				? []
				: [
						earned("practice_70_wpm", "2026-11-20T18:00:00.000Z", 1),
						earned("practice_95_accuracy", "2026-09-01T10:04:00.000Z", 2),
						earned("practice_1_test", "2026-09-01T10:04:00.000Z", 3),
					],
	} satisfies Profile & Record<string, unknown>;
}

export type UserMe = ReturnType<typeof userMe>;

/** GET /configuration/me */
export const configuration = (
	overrides: Partial<{
		theme: "LIGHT" | "DARK" | "SYSTEM";
		mode: "TIME" | "WORDS";
		time: number;
		words: number;
	}> = {},
) => ({
	id: "c0000000-0000-4000-8000-000000000001",
	theme: "SYSTEM" as const,
	words: 25,
	time: 30,
	mode: "TIME" as const,
	userId: ADA.id,
	...overrides,
});

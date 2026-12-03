import { LINUS, minutesFromNow } from "./people";

type FeedbackStatus = "new" | "seen" | "done";

/** GET /feedback?status=… — admin inbox rows. */
export function feedbackItems(status: FeedbackStatus = "new") {
	return [
		{
			id: "fb000000-0000-4000-8000-000000000001",
			kind: "bug" as const,
			message: "The race countdown froze at 2 on my phone.",
			page: "/typing/race/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
			email: "linus@example.test",
			userAgent: "Mozilla/5.0 (Android 14)",
			status,
			createdAt: minutesFromNow(-30),
			User: {
				username: LINUS.username,
				UserData: { displayName: LINUS.displayName },
			},
		},
		{
			id: "fb000000-0000-4000-8000-000000000002",
			kind: "idea" as const,
			message: "Could we have a Dvorak leaderboard?",
			page: "/leaderboard",
			email: null,
			userAgent: null,
			status,
			createdAt: minutesFromNow(-600),
			User: null,
		},
	];
}

/** GET /growth/weekly — oldest first. */
export function growthWeeks() {
	return [
		{
			week: "2026-11-16",
			racesCreated: 40,
			linkArrivals: 22,
			arrivalsPerRace: 0.55,
			rematches: 12,
			challenges: 4,
			shares: 9,
			guestsSignedUp: 3,
		},
		{
			week: "2026-11-23",
			racesCreated: 52,
			linkArrivals: 61,
			arrivalsPerRace: 1.17,
			rematches: 18,
			challenges: 7,
			shares: 15,
			guestsSignedUp: 6,
		},
	];
}

import {
	type AccountKind,
	BADGES,
	configuration,
	userMe,
} from "../fixtures/account";
import {
	adminOverview,
	adminPractice,
	adminRaces,
	adminRetention,
	adminSystem,
} from "../fixtures/admin";
import {
	bigramStats,
	dailyBoard,
	dailyDay,
	dailyStreak,
	dailyToday,
	keyStats,
	lessonProgress,
	personalBests,
	savedResult,
	today,
} from "../fixtures/practice";
import {
	badgeProgress,
	dashboard,
	emptyDashboard,
	historyRows,
	improvement,
	page,
	raceRows,
} from "../fixtures/profile";
import { grandPrix, raceList } from "../fixtures/race";
import {
	friendList,
	leaderboard,
	leaderboardSummary,
	myRating,
	noFriends,
	notifications,
	ratingBoard,
} from "../fixtures/social";
import { publicStats, racePulse } from "../fixtures/stats";
import type { Auth } from "./auth";
import { fail, type Handler, type Hudson, type HudsonRequest } from "./hudson";

/**
 * What hudson answers when a test doesn't say otherwise: the public endpoints
 * for everyone, and the signed-in account's own data (401 while signed out,
 * as hudson does). It follows the session, so signing in during a test works.
 * Tests override any of it with `hudson.get(...)` etc.
 */
export function installDefaults(hudson: Hudson, auth: Auth) {
	const reset = (kind: AccountKind) => {
		hudson.state.kind = kind;
		hudson.state.me = kind === "visitor" ? null : userMe(kind);
		hudson.state.config = configuration();
	};
	reset(auth.kind);
	auth.onChange = reset;

	const fresh = () =>
		hudson.state.kind === "newcomer" || hudson.state.kind === "guest";
	/** Only for a signed-in caller; `make` builds the reply. */
	const own =
		(make: (request: HudsonRequest) => unknown): Handler =>
		(request: HudsonRequest) =>
			hudson.state.kind === "visitor"
				? fail(401, "Invalid or expired authentication token")
				: make(request);

	/** Admin-only data: 403 for anyone else, as hudson does. */
	const adminOnly =
		(make: () => unknown): Handler =>
		() =>
			hudson.state.kind === "visitor"
				? fail(401, "Invalid or expired authentication token")
				: hudson.state.kind === "admin"
					? make()
					: fail(403, "Admins only");

	hudson
		.get("/stats/public", publicStats())
		.get("/race/pulse", racePulse())
		.get("/grand-prix", grandPrix())
		.get("/extension/links", { browsers: 0, lastUsedAt: null, results: 0 })
		.get(
			"/admin/access",
			own(() => ({ admin: hudson.state.kind === "admin" })),
		)
		.get("/admin/overview", adminOnly(adminOverview))
		.get("/admin/retention", adminOnly(adminRetention))
		.get("/admin/practice", adminOnly(adminPractice))
		.get("/admin/races", adminOnly(adminRaces))
		.get("/admin/system", adminOnly(adminSystem))
		.get("/race", raceList())
		.get("/result/leaderboard", leaderboard())
		.get("/result/leaderboard/summary", leaderboardSummary())
		.get("/ratings", () =>
			ratingBoard({
				me: hudson.state.kind === "visitor" ? null : myRating(),
			}),
		)
		.get("/daily/today", ({ query }) =>
			dailyToday({ language: query.get("language") ?? "english" }),
		)
		.get("/daily/day", ({ query }) =>
			dailyDay(
				query.get("date") ?? undefined,
				query.get("language") ?? undefined,
			),
		)
		.get("/daily/:id/board", dailyBoard())
		.get("/badge", BADGES)
		.post("/growth/share", {})
		.post("/feedback", { id: "fb000000-0000-4000-8000-000000000099" });

	hudson
		.get(
			"/user/me",
			own(() => hudson.state.me),
		)
		.get(
			"/configuration/me",
			own(() => hudson.state.config),
		)
		.patch(
			"/configuration/me",
			own(({ body }) => {
				hudson.state.config = { ...hudson.state.config, ...body };
				return hudson.state.config;
			}),
		)
		.patch(
			"/user/me/preferences",
			own(({ body }) => {
				const { tourDone, ...rest } = body as { tourDone?: boolean };
				Object.assign(hudson.state.me, rest);
				if (tourDone !== undefined) {
					hudson.state.me.tourDoneAt = tourDone
						? new Date().toISOString()
						: null;
				}
				return {
					mutedNotifications: hudson.state.me.mutedNotifications,
					allowGhost: hudson.state.me.allowGhost,
				};
			}),
		)
		.get(
			"/user/me/badge-progress",
			own(() => badgeProgress()),
		)
		.get(
			"/result/me/bests",
			own(() => (fresh() ? [] : personalBests())),
		)
		.get(
			"/stats/me/today",
			own(() => (fresh() ? today({ tests: 0, ms: 0, streak: 0 }) : today())),
		)
		.get(
			"/stats/me/keys",
			own(() => (fresh() ? [] : keyStats())),
		)
		.get(
			"/stats/me/bigrams",
			own(() => (fresh() ? [] : bigramStats())),
		)
		.get(
			"/stats/me/lessons",
			own(() => lessonProgress()),
		)
		.put(
			"/stats/me/lessons",
			own(({ body }) => body),
		)
		.post(
			"/stats/me/merge",
			own(() => ({})),
		)
		.get(
			"/daily/streak/me",
			own(() =>
				fresh() ? dailyStreak({ current: 0, best: 0 }) : dailyStreak(),
			),
		)
		.post("/daily/streak/merge", {})
		.post("/result", savedResult())
		.post("/result/:id/share", ({ params }) => ({
			id: params.id,
			shared: true,
		}))
		.get(
			"/dashboard/me",
			own(() => (fresh() ? emptyDashboard() : dashboard())),
		)
		.get(
			"/dashboard/me/history",
			own(() => page(fresh() ? [] : historyRows())),
		)
		.get(
			"/dashboard/me/races",
			own(() => page(fresh() ? [] : raceRows())),
		)
		.get(
			"/dashboard/me/improvement",
			own(() => (fresh() ? null : improvement())),
		)
		.get(
			"/friend",
			own(() => (fresh() ? noFriends() : friendList())),
		)
		.post(
			"/friend/:id/accept",
			own(({ params }) => ({ status: "friends", friendshipId: params.id })),
		)
		.delete(
			"/friend/:id",
			own(() => ({})),
		)
		.get(
			"/notification",
			own(() => (fresh() ? [] : notifications())),
		)
		.patch(
			"/notification/:id/read",
			own(() => ({})),
		)
		.patch(
			"/notification/read-all",
			own(() => ({})),
		);
}

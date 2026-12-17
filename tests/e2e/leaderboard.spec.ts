import {
	leaderboard,
	leaderboardSummary,
	myRating,
	ratingBoard,
} from "../fixtures/social";
import { LeaderboardPage } from "../pages/leaderboard";
import { delayed, fail } from "../support/hudson";
import { expect, test } from "../support/test";

test.describe("leaderboard", () => {
	test("ranks typists by their best for the chosen test", async ({
		page,
		hudson,
	}) => {
		const board = new LeaderboardPage(page);
		await board.goto();
		await expect(board.heading).toBeVisible();
		await expect(
			page.getByText("Each typist's best 30 seconds in English."),
		).toBeVisible();
		await expect(board.rows).toHaveCount(4);
		await expect(board.rows.first()).toContainText("1");
		await expect(board.rows.first()).toContainText("Grace Hopper");
		await expect(board.rows.first()).toContainText("@grace_hopper");
		await expect(board.rows.first()).toContainText("131");
		await expect(board.rows.first()).toContainText("97.5%");
		await expect(
			board.row("Grace Hopper").getByRole("link", { name: /Grace Hopper/ }),
		).toHaveAttribute("href", "/u/grace_hopper");

		const request = hudson.calls("GET", "/result/leaderboard")[0];
		expect(Object.fromEntries(request.query)).toEqual({
			mode: "TIME",
			submode: "30",
			language: "english",
			limit: "100",
		});
	});

	test("puts the top three on a podium, winner in the middle", async ({
		page,
	}) => {
		const board = new LeaderboardPage(page);
		await board.goto();
		await expect(board.podium.getByRole("listitem")).toHaveCount(3);
		await expect(board.podium.getByRole("listitem")).toHaveText([
			/Linus Torvalds/,
			/Grace Hopper/,
			/Margaret Hamilton/,
		]);
	});

	test("summarises the board", async ({ page }) => {
		const board = new LeaderboardPage(page);
		await board.goto();
		await expect(board.stat("typists")).toContainText("4");
		await expect(board.stat("top speed")).toContainText("131");
		await expect(board.stat("top speed")).toContainText("Grace Hopper");
		await expect(board.stat("median best")).toContainText("108.5");
		await expect(board.stat("your rank")).toContainText("Sign in to be ranked");
	});

	test("switching the test asks for that board", async ({ page, hudson }) => {
		const board = new LeaderboardPage(page);
		await board.goto();
		await expect(board.rows).toHaveCount(4);
		const asked = (want: Record<string, string>) =>
			hudson.next("GET", "/result/leaderboard", {
				where: (r) =>
					Object.entries(want).every(([k, v]) => r.query.get(k) === v),
			});

		let next = asked({ mode: "TIME", submode: "60" });
		await board.test.getByRole("button", { name: "60s" }).click();
		await next;
		await expect(
			board.test.getByRole("button", { name: "60s" }),
		).toHaveAttribute("aria-pressed", "true");

		// Switching to words starts at 25 words.
		next = asked({ mode: "WORDS", submode: "25" });
		await board.test.getByRole("radio", { name: "Words", exact: true }).click();
		await next;
		await expect(
			page.getByText("Each typist's best 25 words in English."),
		).toBeVisible();

		next = asked({ mode: "WORDS", punctuation: "false", numbers: "false" });
		await board.test.getByRole("radio", { name: "Plain words" }).click();
		await next;
		await expect(
			page.getByText(/without punctuation or numbers/),
		).toBeVisible();

		next = asked({ language: "spanish", punctuation: "false" });
		await board.language.click();
		await page.getByRole("option", { name: /Spanish/ }).click();
		await next;
		await expect(page.getByText(/in Spanish/)).toBeVisible();
		// The summary follows the same filters.
		expect(
			hudson
				.calls("GET", "/result/leaderboard/summary")
				.some((r) => r.query.get("language") === "spanish"),
		).toBe(true);
	});

	test("keeps the last board on screen while the next one loads", async ({
		page,
		hudson,
	}) => {
		const board = new LeaderboardPage(page);
		await board.goto();
		await expect(board.rows).toHaveCount(4);
		hudson.get("/result/leaderboard", delayed(leaderboard().slice(0, 1), 1500));
		await board.test.getByRole("button", { name: "60s" }).click();
		await expect(board.rows).toHaveCount(4);
		await expect(board.rows).toHaveCount(1);
	});

	test("an empty board invites the first result", async ({ page, hudson }) => {
		hudson.get("/result/leaderboard", []);
		hudson.get("/result/leaderboard/summary", {
			typists: 0,
			median: null,
			top: null,
			me: null,
		});
		const board = new LeaderboardPage(page);
		await board.goto();
		await expect(board.table).toContainText(
			"No results for this test yet. Set the first time.",
		);
		await expect(board.podium).toHaveCount(0);
		await expect(board.stat("top speed")).toContainText("–");
	});

	test("an error is shown in place of the rows", async ({ page, hudson }) => {
		hudson.get("/result/leaderboard", fail(500, "Database unavailable"));
		const board = new LeaderboardPage(page);
		await board.goto();
		await expect(board.table).toContainText(
			"Couldn't load the leaderboard: Database unavailable",
		);
	});

	test("visitors are asked to sign in to be ranked", async ({ page }) => {
		const board = new LeaderboardPage(page);
		await board.goto();
		await expect(
			board.standing.getByRole("link", { name: "Sign in" }),
		).toHaveAttribute("href", "/login?callbackURL=/leaderboard");
		await expect(
			board.standing.getByRole("link", { name: "Take this test" }),
		).toHaveAttribute("href", "/typing/practice?subMode=30");
	});

	test("'Take this test' follows the chosen test", async ({ page }) => {
		const board = new LeaderboardPage(page);
		await board.goto();
		await board.test.getByRole("radio", { name: "Words", exact: true }).click();
		await board.test.getByRole("button", { name: "50 words" }).click();
		await board.standing.getByRole("link", { name: "Take this test" }).click();
		await expect(page).toHaveURL(/\/typing\/practice\?mode=words&subMode=50/);
	});

	test.describe("signed in", () => {
		test.use({ account: "member" });

		test("shows your rank, your best and who to pass next", async ({
			page,
			hudson,
		}) => {
			hudson.get(
				"/result/leaderboard/summary",
				leaderboardSummary({
					rank: 4,
					wpm: 92,
					accuracy: 96.5,
					createdAt: "2026-11-20T18:00:00.000Z",
				}),
			);
			const board = new LeaderboardPage(page);
			await board.goto();
			await expect(board.standing).toContainText("#4");
			await expect(board.standing).toContainText("of 4");
			await expect(board.standing).toContainText("Your best: 92 wpm · 96.5%");
			await expect(board.standing).toContainText(
				"13 wpm to pass Margaret Hamilton for #3.",
			);
			await expect(board.stat("your rank")).toContainText("#4");
			await expect(board.row("Ada Lovelace")).toContainText("you");
		});

		test("without a result for the test, says so", async ({ page }) => {
			const board = new LeaderboardPage(page);
			await board.goto();
			await expect(board.standing).toContainText(
				"You haven't taken this test yet.",
			);
			await expect(board.stat("your rank")).toContainText(
				"No result for this test yet",
			);
		});
	});

	test.describe("unverified", () => {
		test.use({ account: "unverified" });

		test("is told verifying puts them on the board", async ({ page }) => {
			const board = new LeaderboardPage(page);
			await board.goto();
			await expect(board.standing).toContainText(
				"Verify your email to appear on the leaderboard.",
			);
		});
	});

	test("has no accessibility violations", async ({ page, a11y }) => {
		const board = new LeaderboardPage(page);
		await board.goto();
		await expect(board.rows).toHaveCount(4);
		await a11y.check();
	});
});

test.describe("leaderboard periods", () => {
	test("this week asks for the week's board and says when it starts over", async ({
		page,
		hudson,
	}) => {
		const board = new LeaderboardPage(page);
		await board.goto();
		await expect(board.rows).toHaveCount(4);
		const endsAt = new Date(Date.now() + 3 * 86_400_000).toISOString();
		hudson.get("/result/leaderboard/summary", {
			...leaderboardSummary(),
			endsAt,
		});
		const asked = hudson.next("GET", "/result/leaderboard", {
			where: (r) => r.query.get("period") === "week",
		});
		await page
			.getByRole("region", { name: "When" })
			.getByRole("radio", { name: "Week" })
			.click();
		await asked;
		await expect(
			page.getByText(/set this week \(from Monday, UTC\)/),
		).toBeVisible();
		await expect(page.getByText("Starts over in 3 days.")).toBeVisible();
	});

	test("an empty month invites the first time of the month", async ({
		page,
		hudson,
	}) => {
		const board = new LeaderboardPage(page);
		await board.goto();
		await expect(board.rows).toHaveCount(4);
		hudson.get("/result/leaderboard", []);
		await page
			.getByRole("region", { name: "When" })
			.getByRole("radio", { name: "Month" })
			.click();
		await expect(
			page.getByText("Nobody has set a time this month yet. Be the first."),
		).toBeVisible();
	});
});

test.describe("race rating board", () => {
	const ratingTable = (page: import("@playwright/test").Page) =>
		page.getByRole("table", { name: "Race rating board" });
	const yourRating = (page: import("@playwright/test").Page) =>
		page.getByRole("region", { name: "Your rating" });

	test("opens from the board switch and lists racers by rating", async ({
		page,
	}) => {
		await page.goto("/leaderboard");
		await page
			.getByRole("region", { name: "Board" })
			.getByRole("radio", { name: "Race rating" })
			.click();
		await expect(page).toHaveURL("/leaderboard?board=races");
		await expect(
			page.getByRole("heading", { level: 1, name: "Race rating" }),
		).toBeVisible();
		const rows = ratingTable(page).locator("tbody tr");
		await expect(rows).toHaveCount(4);
		await expect(rows.first()).toContainText("Grace Hopper");
		await expect(rows.first()).toContainText("1402");
		await expect(rows.first()).toContainText("1422");
		await expect(page.getByText("4 rated racers.")).toBeVisible();
	});

	test("lays out like the typing board: stats, then a podium", async ({
		page,
	}) => {
		const board = new LeaderboardPage(page);
		await page.goto("/leaderboard?board=races");
		await expect(board.stat("racers")).toContainText("4");
		await expect(board.stat("top rating")).toContainText("1402");
		await expect(board.stat("top rating")).toContainText("Grace Hopper");
		await expect(board.stat("your rank")).toContainText("Sign in to be ranked");
		const steps = board.podium.getByRole("listitem");
		await expect(steps).toHaveText([
			/Linus Torvalds.*1310/,
			/Grace Hopper.*1402/,
			/Margaret Hamilton.*1255/,
		]);
		await expect(steps.nth(1)).toContainText("wins");
	});

	test("visitors are told to sign in; guests race unrated", async ({
		page,
	}) => {
		await page.goto("/leaderboard?board=races");
		await expect(yourRating(page)).toContainText(
			"Sign in and race to get a rating.",
		);
		await expect(page.getByRole("region", { name: "Who" })).toHaveCount(0);
	});

	test("nobody placed yet: says how to be first", async ({ page, hudson }) => {
		hudson.get("/ratings", ratingBoard({ entries: [], racers: 0 }));
		await page.goto("/leaderboard?board=races");
		await expect(ratingTable(page)).toContainText(
			"Nobody has placed yet. Race 5 rated races to be the first.",
		);
	});

	test("a failed board says why", async ({ page, hudson }) => {
		hudson.get("/ratings", fail(503, "Rating board is resting"));
		await page.goto("/leaderboard?board=races");
		await expect(ratingTable(page)).toContainText(
			"Couldn't load the rating board: Rating board is resting",
		);
	});

	test.describe("signed in", () => {
		test.use({ account: "member" });

		test("shows your rating and rank and marks your row", async ({ page }) => {
			await page.goto("/leaderboard?board=races");
			await expect(yourRating(page)).toContainText("1184");
			await expect(yourRating(page)).toContainText("#4 of 4");
			await expect(yourRating(page)).toContainText(
				"Peak 1212 · 31 rated races",
			);
			await expect(
				ratingTable(page)
					.locator("tbody tr")
					.filter({ hasText: "Ada Lovelace" }),
			).toContainText("you");
		});

		test("the stats show your rating and rank", async ({ page }) => {
			const board = new LeaderboardPage(page);
			await page.goto("/leaderboard?board=races");
			await expect(board.stat("your rating")).toContainText("1184");
			await expect(board.stat("your rating")).toContainText("Peak 1212");
			await expect(board.stat("your rank")).toContainText("#4");
			await expect(board.stat("your rank")).toContainText("of 4");
		});

		test("before placing, counts the races left", async ({ page, hudson }) => {
			hudson.get(
				"/ratings",
				ratingBoard({
					me: myRating({
						rating: 1024,
						races: 2,
						placed: false,
						provisional: true,
						racesToPlace: 3,
						rank: null,
					}),
				}),
			);
			await page.goto("/leaderboard?board=races");
			await expect(yourRating(page)).toContainText(
				"3 more rated races to appear on the board.",
			);
			await expect(yourRating(page)).toContainText("Still settling");
			const board = new LeaderboardPage(page);
			await expect(board.stat("your rank")).toContainText(
				"3 more races to place",
			);
		});

		test("can narrow to you and your friends", async ({ page, hudson }) => {
			await page.goto("/leaderboard?board=races");
			await expect(ratingTable(page).locator("tbody tr")).toHaveCount(4);
			const asked = hudson.next("GET", "/ratings", {
				where: (r) => r.query.get("scope") === "friends",
			});
			await page
				.getByRole("region", { name: "Who" })
				.getByRole("radio", { name: "Friends" })
				.click();
			await asked;
			await expect(page.getByText("You and your friends.")).toBeVisible();
		});
	});

	test("has no accessibility violations", async ({ page, a11y }) => {
		await page.goto("/leaderboard?board=races");
		await expect(ratingTable(page).locator("tbody tr")).toHaveCount(4);
		await a11y.check();
	});
});

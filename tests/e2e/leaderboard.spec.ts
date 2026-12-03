import { leaderboard, leaderboardSummary } from "../fixtures/social";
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

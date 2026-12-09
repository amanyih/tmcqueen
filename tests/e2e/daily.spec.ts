import type { Page } from "@playwright/test";
import { ADA } from "../fixtures/people";
import { dailyBoard, dailyStreak, dailyToday } from "../fixtures/practice";
import { fail } from "../support/hudson";
import { expect, test } from "../support/test";

const board = (page: Page) =>
	page.getByRole("region", { name: "Daily leaderboard" });
const days = (page: Page) => page.getByRole("list", { name: "Pick a day" });

test.describe("daily challenge", () => {
	test("today's board in English by default", async ({ page, hudson }) => {
		await page.goto("/daily");
		await expect(page.getByRole("heading", { level: 1 })).toHaveText(
			"Today · English",
		);
		await expect(
			page.getByText("The same 18 words for everyone."),
		).toBeVisible();
		const rows = board(page).locator("tbody tr");
		await expect(rows).toHaveCount(3);
		await expect(rows.first()).toContainText("Grace Hopper");
		await expect(rows.first().getByLabel("1st")).toBeVisible();
		await expect(rows.first()).toContainText("121");
		await expect(rows.first()).toContainText("99.0%");
		await expect(rows.first()).toContainText("01:00");
		const today = new Date().toISOString().slice(0, 10);
		const asked = hudson.calls("GET", "/daily/day")[0];
		expect(asked.query.get("date")).toBe(today);
		expect(asked.query.get("language")).toBe("english");
	});

	test("summarises the day", async ({ page }) => {
		await page.goto("/daily");
		const stats = page
			.getByRole("region", { name: "Today" })
			.filter({ has: page.getByRole("term") });
		await expect(stats).toContainText(/Typists\s*3/);
		await expect(stats).toContainText(/Top\s*121/);
		await expect(stats).toContainText(/Median\s*97/);
	});

	test("links to play today's text", async ({ page }) => {
		await page.goto("/daily");
		await page.getByRole("link", { name: "Play today's daily" }).click();
		await expect(page).toHaveURL("/typing/practice?kind=daily");
	});

	test("lists the last seven days and opens a past one", async ({
		page,
		hudson,
	}) => {
		await page.goto("/daily");
		const buttons = days(page).getByRole("button");
		await expect(buttons).toHaveCount(7);
		await expect(buttons.first()).toHaveText(/^Today/);
		await expect(buttons.first()).toHaveAttribute("aria-current", "date");
		await expect(buttons.nth(1)).toHaveText(/^Yesterday/);

		const yesterday = new Date(Date.now() - 86_400_000)
			.toISOString()
			.slice(0, 10);
		const asked = hudson.next("GET", "/daily/day", {
			where: (r) => r.query.get("date") === yesterday,
		});
		await buttons.nth(1).click();
		await asked;
		await expect(buttons.nth(1)).toHaveAttribute("aria-current", "date");
		await expect(
			page.getByRole("link", { name: /Play today's daily/ }),
		).toHaveCount(0);
	});

	test("a day nobody played says so", async ({ page, hudson }) => {
		await page.goto("/daily");
		hudson.get("/daily/day", fail(404, "No daily"));
		await days(page).getByRole("button").nth(3).click();
		await expect(board(page)).toContainText(
			"Nobody played the English daily that day.",
		);
	});

	test("an empty board today invites the first run", async ({
		page,
		hudson,
	}) => {
		hudson.get("/daily/:id/board", []);
		await page.goto("/daily");
		await expect(board(page)).toContainText(
			"Nobody yet. Set the time to beat.",
		);
	});

	test("another language has its own daily", async ({ page, hudson }) => {
		await page.goto("/daily");
		const asked = hudson.next("GET", "/daily/day", {
			where: (r) => r.query.get("language") === "french",
		});
		await page.getByRole("button", { name: "Language" }).click();
		await page.getByRole("option", { name: /French/ }).click();
		await asked;
		await expect(page.getByRole("heading", { level: 1 })).toHaveText(
			"Today · French",
		);
		await expect(
			page.getByRole("link", { name: "Play today's daily" }),
		).toHaveAttribute("href", "/typing/practice?kind=daily&language=french");
	});

	test("friends only is for signed-in typists", async ({ page }) => {
		await page.goto("/daily");
		await page.getByRole("radio", { name: "Friends" }).click();
		await expect(board(page)).toContainText(
			"to race your friends on the daily.",
		);
		await expect(
			board(page).getByRole("link", { name: "Sign in" }),
		).toHaveAttribute("href", "/login?callbackURL=/daily");
	});

	test("a visitor's streak lives on this device", async ({ page }) => {
		await page.goto("/daily");
		const streak = page.getByRole("region", { name: "Your streak" });
		await expect(streak).toContainText(/0\s*days in a row/);
		await expect(streak).toContainText("Play today to start a streak");
		await expect(streak).toContainText("Kept on this device.");
	});

	test.describe("signed in", () => {
		test.use({ account: "member" });

		test("shows your streak and best from the account", async ({ page }) => {
			await page.goto("/daily");
			const streak = page.getByRole("region", { name: "Your streak" });
			await expect(streak).toContainText(/6\s*days in a row/);
			await expect(streak).toContainText(
				"Play today to keep it going · best 11",
			);
			await expect(streak).not.toContainText("Kept on this device.");
		});

		test("marks your row and place", async ({ page, hudson }) => {
			hudson.get("/daily/:id/board", [
				...dailyBoard(),
				{
					...dailyBoard()[2],
					rank: 4,
					userId: ADA.id,
					username: ADA.username,
					displayName: ADA.displayName,
					wpm: 80,
				},
			]);
			await page.goto("/daily");
			await expect(page.getByText(/You:\s*#4\s*of 4 · 80 wpm/)).toBeVisible();
			await expect(
				board(page).locator("tbody tr").filter({ hasText: "Ada Lovelace" }),
			).toContainText("you");
		});

		test("after playing, offers to practise today's text", async ({
			page,
			hudson,
		}) => {
			hudson.get(
				"/daily/today",
				dailyToday({ me: { attempts: 1, rank: 2, wpm: 97, accuracy: 98 } }),
			);
			hudson.get(
				"/daily/streak/me",
				dailyStreak({ playedToday: true, current: 7 }),
			);
			await page.goto("/daily");
			await expect(
				page.getByRole("link", { name: "Practice today's text" }),
			).toBeVisible();
			await expect(
				page.getByRole("region", { name: "Your streak" }),
			).toContainText("Done for today");
		});

		test("after playing, counts down to the next daily", async ({
			page,
			hudson,
		}) => {
			const today = dailyToday();
			const endsAt = new Date(today.endsAt).getTime();
			const start = endsAt - 65 * 60_000 - 9_000;
			await page.clock.install({ time: start - 60_000 });
			hudson.get(
				"/daily/today",
				dailyToday({ me: { attempts: 1, rank: 2, wpm: 97, accuracy: 98 } }),
			);
			hudson.get(
				"/daily/streak/me",
				dailyStreak({ playedToday: true, current: 7 }),
			);
			await page.goto("/daily");
			const streak = page.getByRole("region", { name: "Your streak" });
			const timer = streak.getByRole("timer", {
				name: "Time until the next daily",
			});
			await expect(timer).toBeVisible();
			// Loaded; stop time at a known moment.
			await page.clock.pauseAt(start);
			await expect(timer).toHaveText("01:05:09");
			await page.clock.runFor(2_000);
			await expect(timer).toHaveText("01:05:07");

			// At midnight UTC it fetches the new day by itself.
			const fetches = hudson.calls("GET", "/daily/today").length;
			await page.clock.runFor(65 * 60_000 + 8_000);
			await expect(streak).toContainText("A new daily is ready");
			await expect
				.poll(() => hudson.calls("GET", "/daily/today").length)
				.toBeGreaterThan(fetches);
		});

		test("before playing, there's no countdown", async ({ page }) => {
			await page.goto("/daily");
			await expect(
				page.getByRole("region", { name: "Your streak" }),
			).toContainText("Play today");
			await expect(page.getByRole("timer")).toHaveCount(0);
		});

		test("friends only asks for your friends' runs", async ({
			page,
			hudson,
		}) => {
			await page.goto("/daily");
			await expect(board(page).locator("tbody tr")).toHaveCount(3);
			hudson.get("/daily/:id/board", []);
			const asked = hudson.next("GET", "/daily/:id/board", {
				where: (r) => r.query.get("scope") === "friends",
			});
			await page.getByRole("radio", { name: "Friends" }).click();
			await asked;
			await expect(board(page)).toContainText(
				"None of your friends have played this one yet.",
			);
		});
	});

	test("has no accessibility violations", async ({ page, a11y }) => {
		await page.goto("/daily");
		await expect(board(page).locator("tbody tr")).toHaveCount(3);
		await a11y.check();
	});
});

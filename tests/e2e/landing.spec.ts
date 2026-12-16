import { dailyStreak } from "../fixtures/practice";
import { publicStats, racePulse } from "../fixtures/stats";
import { LandingPage } from "../pages/landing";
import { delayed, fail } from "../support/hudson";
import { expect, test } from "../support/test";

test.describe("landing page", () => {
	test("introduces Keys with the two ways in", async ({ page }) => {
		const landing = new LandingPage(page);
		await landing.goto();
		await expect(page).toHaveTitle(/Keys/);
		await expect(landing.heading).toBeVisible();
		await expect(landing.practiceLink).toHaveAttribute(
			"href",
			"/typing/practice",
		);
		await expect(landing.raceLink).toHaveAttribute("href", "/typing/race");
	});

	test("shows the live numbers from hudson", async ({ page }) => {
		const landing = new LandingPage(page);
		await landing.goto();
		await expect(landing.tile("Racing now")).toContainText("3");
		await expect(landing.tile("Racing now")).toContainText("17 racers in");
		await expect(landing.tile("Racing now")).toContainText("8 open grids");
		await expect(landing.tile("Tests today")).toContainText("812");
		await expect(landing.tile("Accuracy today")).toContainText("96%");
		await expect(landing.tile("Languages")).toContainText("15");
		await expect(landing.tile("Fastest today")).toContainText("Grace Hopper");
		await expect(landing.tile("Fastest today")).toContainText("131");
		await expect(
			landing.tile("Fastest today").getByRole("link", { name: "Grace Hopper" }),
		).toHaveAttribute("href", "/u/grace_hopper");
		await expect(landing.tile("Fresh personal bests")).toContainText(
			"Linus Torvalds",
		);
		await expect(landing.tile("All-time top speed")).toContainText(
			"Margaret Hamilton",
		);
	});

	test("invites the first typist when nobody has typed today", async ({
		page,
		hudson,
	}) => {
		hudson.get(
			"/stats/public",
			publicStats({ fastestToday: null, recentPbs: [] }),
		);
		const landing = new LandingPage(page);
		await landing.goto();
		await expect(landing.tile("Fastest today")).toContainText(
			"Nobody yet — set the pace.",
		);
		await expect(landing.tile("Fresh personal bests")).toContainText(
			"The first PB of the day is up for grabs.",
		);
	});

	test("keeps a placeholder while the numbers load", async ({
		page,
		hudson,
	}) => {
		hudson.get("/stats/public", delayed(publicStats(), 1500));
		const landing = new LandingPage(page);
		await landing.goto();
		await expect(landing.live).toHaveCount(0);
		await expect(landing.tile("Racing now")).toBeVisible();
	});

	test("still works when the stats can't be loaded", async ({
		page,
		hudson,
	}) => {
		hudson.get("/stats/public", fail(503, "Unavailable"));
		const landing = new LandingPage(page);
		await landing.goto();
		await expect(landing.practiceLink).toBeVisible();
		await expect(landing.live).toHaveCount(0);
	});

	test("scrolls the latest race winners", async ({ page }) => {
		const landing = new LandingPage(page);
		await landing.goto();
		await expect(landing.winners).toContainText("Grace Hopper");
		await expect(landing.winners).toContainText("won Copper Grand Prix");
		await expect(landing.winners).toContainText("119 wpm");
	});

	test("hides the winners strip when no race has finished", async ({
		page,
		hudson,
	}) => {
		hudson.get("/race/pulse", racePulse({ recent: [] }));
		const landing = new LandingPage(page);
		await landing.goto();
		await expect(landing.heading).toBeVisible();
		await expect(landing.winners).toHaveCount(0);
	});

	test("the background video can be turned off and stays off", async ({
		page,
	}) => {
		const landing = new LandingPage(page);
		await landing.goto();
		await expect(landing.videoToggle).toHaveAttribute("aria-pressed", "true");
		await landing.videoToggle.click();
		await expect(landing.videoToggle).toHaveAttribute("aria-pressed", "false");
		await expect(landing.videoToggle).toHaveAccessibleName(
			"Turn on background video",
		);
		await page.reload();
		await expect(landing.videoToggle).toHaveAttribute("aria-pressed", "false");
	});

	test("visitors with reduced motion get no video", async ({ browser }) => {
		const context = await browser.newContext({ reducedMotion: "reduce" });
		const page = await context.newPage();
		await page.addInitScript(() =>
			sessionStorage.setItem("keys:daily-nudged", "1"),
		);
		await page.route("http://localhost:5000/**", (r) =>
			r.fulfill({ json: { success: true, data: null } }),
		);
		await page.goto("/");
		await expect(
			page.getByRole("button", { name: "Turn on background video" }),
		).toHaveAttribute("aria-pressed", "false");
		await context.close();
	});

	test("switches between light and dark, and remembers it", async ({
		page,
	}) => {
		const landing = new LandingPage(page);
		await landing.goto();
		const html = page.locator("html");
		const pick = async (name: string) => {
			await page.getByRole("button", { name: "Toggle theme" }).click();
			await page.getByRole("menuitem", { name }).click();
		};
		await pick("Light");
		await expect(html).not.toHaveClass(/\bdark\b/);
		await pick("Dark");
		await expect(html).toHaveClass(/\bdark\b/);
		await page.reload();
		await expect(html).toHaveClass(/\bdark\b/);
	});

	test("a visitor is offered sign in", async ({ page }) => {
		const landing = new LandingPage(page);
		await landing.goto();
		await expect(landing.signIn).toHaveAttribute("href", "/login");
		await expect(
			page.getByRole("button", { name: /Account menu/ }),
		).toHaveCount(0);
	});

	test.describe("signed in", () => {
		test.use({ account: "member" });

		test("shows the account menu instead of sign in", async ({ page }) => {
			const landing = new LandingPage(page);
			await landing.goto();
			await expect(
				page.getByRole("button", { name: "Account menu" }),
			).toBeVisible();
			await expect(landing.signIn).toHaveCount(0);
		});
	});

	test("has no accessibility violations", async ({ page, a11y }) => {
		const landing = new LandingPage(page);
		await landing.goto();
		await expect(landing.tile("Racing now")).toBeVisible();
		await a11y.check();
	});
});

test.describe("opening the site before today's daily", () => {
	test.use({ dailyNudge: true });

	test("takes you straight to today's daily", async ({ page }) => {
		await page.goto("/");
		await expect(page).toHaveURL("/typing/practice?kind=daily");
	});

	test("only once a visit: the home page stays after that", async ({
		page,
	}) => {
		await page.goto("/");
		await expect(page).toHaveURL("/typing/practice?kind=daily");
		await page.goto("/");
		await expect(new LandingPage(page).heading).toBeVisible();
		await page.waitForTimeout(500);
		await expect(page).toHaveURL("/");
	});

	test("with today's daily done here, you stay on the home page", async ({
		page,
	}) => {
		const today = new Date().toISOString().slice(0, 10);
		await page.addInitScript(
			(day) => localStorage.setItem("keys:daily-days", JSON.stringify([day])),
			today,
		);
		await page.goto("/");
		await expect(new LandingPage(page).heading).toBeVisible();
		await page.waitForTimeout(500);
		await expect(page).toHaveURL("/");
	});

	test.describe("signed in", () => {
		test.use({ account: "member" });

		test("your account decides, even if this device hasn't played", async ({
			page,
			hudson,
		}) => {
			hudson.get("/daily/streak/me", dailyStreak({ playedToday: true }));
			await page.goto("/");
			await expect(new LandingPage(page).heading).toBeVisible();
			await page.waitForTimeout(500);
			await expect(page).toHaveURL("/");
		});

		test("not played on any device, you go to the daily", async ({ page }) => {
			await page.goto("/");
			await expect(page).toHaveURL("/typing/practice?kind=daily");
		});
	});
});

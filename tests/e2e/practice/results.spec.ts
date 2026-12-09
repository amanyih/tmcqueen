import { personalBests, savedResult } from "../../fixtures/practice";
import { notifications } from "../../fixtures/social";
import { PracticePage } from "../../pages/practice";
import { Shell } from "../../pages/shell";
import { stubShareCards } from "../../support/cards";
import { delayed, fail } from "../../support/hudson";
import { expect, test } from "../../support/test";

test.describe("saving results", () => {
	test.use({ account: "member" });

	test("a finished test is saved with everything the report shows", async ({
		page,
		hudson,
	}) => {
		const practice = new PracticePage(page);
		await practice.goto("mode=words&subMode=10");
		const saved = hudson.next("POST", "/result");
		const text = await practice.text();
		await practice.finish();

		const { body } = await saved;
		expect(body).toMatchObject({
			kind: "free",
			mode: "WORDS",
			submode: 10,
			testLanguage: "english",
			punctuation: false,
			numbers: false,
			accuracy: 100,
			charStats: { incorrect: 0 },
		});
		expect(body.attemptId).toMatch(/^[0-9a-f-]{36}$/);
		expect(body.wpm).toBeGreaterThan(0);
		expect(body.rawWpm).toBeGreaterThanOrEqual(body.wpm);
		// One gap between each pair of keys typed.
		expect(body.keySpacing).toHaveLength(Array.from(text).length - 1);
		expect(body.wpmSeries.length).toBeGreaterThan(0);
		expect(body.wpmSeries).toHaveLength(body.rawSeries.length);
		expect(Object.keys(body.keyStats).length).toBeGreaterThan(3);
		await expect(
			practice.results.getByText("Saved to your profile."),
		).toBeVisible();
	});

	test("says 'Saving…' until hudson answers", async ({ page, hudson }) => {
		hudson.post("/result", delayed(savedResult(), 1500));
		const practice = new PracticePage(page);
		await practice.goto("mode=words&subMode=10");
		await practice.finish();
		await expect(practice.results.getByText("Saving…")).toBeVisible();
		await expect(
			practice.results.getByText("Saved to your profile."),
		).toBeVisible();
	});

	test("a result whose numbers don't add up isn't saved, and says why", async ({
		page,
		hudson,
	}) => {
		hudson.post("/result", fail(400, "Implausible result"));
		const shell = new Shell(page);
		const practice = new PracticePage(page);
		await practice.goto("mode=words&subMode=10");
		await practice.finish();
		await expect(
			practice.results.getByText(
				"Not saved: this result's numbers didn't add up.",
			),
		).toBeVisible();
		await expect(shell.toast("This result wasn't saved")).toBeVisible();
	});

	test("saving too fast is explained", async ({ page, hudson }) => {
		hudson.post("/result", fail(429, "Too Many Requests"));
		const shell = new Shell(page);
		const practice = new PracticePage(page);
		await practice.goto("mode=words&subMode=10");
		await practice.finish();
		await expect(
			practice.results.getByText("Could not save this result."),
		).toBeVisible();
		await expect(shell.toast("Could not save your result")).toContainText(
			"You're saving results very quickly",
		);
	});

	test("a network failure asks to check the connection", async ({
		page,
		hudson,
	}) => {
		hudson.post("/result", fail(503, "Unavailable"));
		const shell = new Shell(page);
		const practice = new PracticePage(page);
		await practice.goto("mode=words&subMode=10");
		await practice.finish();
		await expect(shell.toast("Could not save your result")).toContainText(
			"Check your connection and try again.",
		);
	});

	test("a new badge pops up once, as its notification", async ({
		page,
		hudson,
	}) => {
		hudson.post(
			"/result",
			savedResult({ newBadges: [{ name: "Supersonic", xp: 400 }] }),
		);
		const shell = new Shell(page);
		const practice = new PracticePage(page);
		await practice.goto("mode=words&subMode=10");
		await expect(shell.notifications).toHaveAccessibleName(
			"Notifications (2 unread)",
		);
		hudson.get("/notification", () => [
			{
				id: "n0000000-0000-4000-8000-000000000020",
				title: "Badge unlocked: Supersonic",
				description: "Reach 100 WPM on a practice test. (+400 XP)",
				type: "SUCCESS",
				kind: "badge_wpm",
				targetUrl: "/profile",
				readAt: null,
				createdAt: new Date().toISOString(),
			},
			...notifications(),
		]);
		await practice.finish();
		// Fetched straight away, without waiting for the live ping.
		await expect(shell.toast("Badge unlocked: Supersonic")).toContainText(
			"+400 XP",
		);
		await expect(shell.toast("Badge unlocked")).toHaveCount(1);
	});

	test("a first result for a test is called out", async ({ page }) => {
		const practice = new PracticePage(page);
		await practice.goto("mode=words&subMode=10");
		await practice.finish();
		await expect(
			practice.results.getByText("First result for this test"),
		).toBeVisible();
	});

	test("beating the personal best says by how much", async ({
		page,
		hudson,
	}) => {
		hudson.get("/result/me/bests", [
			{ ...personalBests()[0], mode: "WORDS", submode: 10, wpm: 5 },
		]);
		const practice = new PracticePage(page);
		await practice.goto("mode=words&subMode=10");
		await practice.finish();
		await expect(
			practice.results.getByText(/New personal best\s*\+\d+/),
		).toBeVisible();
	});

	test("falling short of the best shows the gap", async ({ page, hudson }) => {
		hudson.get("/result/me/bests", [
			{ ...personalBests()[0], mode: "WORDS", submode: 10, wpm: 9999 },
		]);
		const practice = new PracticePage(page);
		await practice.goto("mode=words&subMode=10");
		await practice.finish();
		await expect(
			practice.results.getByText(/\d+ below your best\s*\(9999\)/),
		).toBeVisible();
	});

	test("drills are saved but never compared with personal bests", async ({
		page,
		hudson,
	}) => {
		const practice = new PracticePage(page);
		await practice.goto("kind=drill&drill=home");
		const saved = hudson.next("POST", "/result");
		await practice.finish();
		expect((await saved).body).toMatchObject({ kind: "drill", mode: "WORDS" });
		await expect(
			practice.results.getByText(/personal best|First result/),
		).toHaveCount(0);
		await expect(practice.results).toContainText("Home row drill");
	});

	test("an unverified account is told the result isn't ranked", async ({
		page,
		auth,
	}) => {
		await auth.signIn("unverified");
		const practice = new PracticePage(page);
		await practice.goto("mode=words&subMode=10");
		await practice.finish();
		await expect(page.getByText("This result isn't ranked yet.")).toBeVisible();
	});

	test("sharing links to the saved result", async ({
		page,
		hudson,
		context,
	}) => {
		await context.grantPermissions(["clipboard-read", "clipboard-write"]);
		const cards = await stubShareCards(page);
		const practice = new PracticePage(page);
		await practice.goto("mode=words&subMode=10");
		await practice.finish();
		await practice.results.getByRole("button", { name: "Share" }).click();
		const dialog = page.getByRole("dialog", { name: "Share your result" });
		const id = savedResult().id;
		await expect(dialog.getByTestId("share-link")).toHaveText(
			new RegExp(`/result/${id}$`),
		);
		expect(hudson.calls("POST", `/result/${id}/share`)).toHaveLength(1);
		await expect(
			dialog.getByRole("img", { name: "Your share card" }),
		).toBeVisible();
		expect(cards).toContain(`/api/card/result/${id}`);

		const recorded = hudson.next("POST", "/growth/share");
		await dialog.getByRole("button", { name: "Copy link" }).click();
		const copied = await page.evaluate(() => navigator.clipboard.readText());
		expect(copied).toMatch(new RegExp(`https?://\\S+/result/${id}$`));
		expect((await recorded).body).toMatchObject({ method: "link" });
	});

	test("a share link that can't be made says so", async ({ page, hudson }) => {
		await stubShareCards(page);
		hudson.post("/result/:id/share", fail(500, "Nope"));
		const practice = new PracticePage(page);
		await practice.goto("mode=words&subMode=10");
		await practice.finish();
		await practice.results.getByRole("button", { name: "Share" }).click();
		await expect(
			page
				.getByRole("dialog")
				.getByText(
					"Couldn't make a link. Check your connection and try again.",
				),
		).toBeVisible();
	});

	test("the lap count and session data refresh after saving", async ({
		page,
		hudson,
	}) => {
		const practice = new PracticePage(page);
		await practice.goto("mode=words&subMode=10");
		const before = hudson.calls("GET", "/stats/me/today").length;
		await practice.finish();
		await expect
			.poll(() => hudson.calls("GET", "/stats/me/today").length)
			.toBeGreaterThan(before);
	});
});

test.describe("a new account's first test", () => {
	test.use({ account: "newcomer" });

	test("is framed as the baseline, with where to go next", async ({ page }) => {
		const practice = new PracticePage(page);
		await practice.goto("mode=words&subMode=10&welcome=1");
		await practice.finish();
		const baseline = page.getByRole("region", { name: "Your baseline" });
		await expect(baseline).toContainText(/\d+ wpm\s*at 100% accuracy/);
		await expect(
			baseline.getByRole("link", { name: /Adaptive practice/ }),
		).toHaveAttribute("href", "/typing/practice?kind=adaptive");
		// It happens once: the URL drops the flag.
		await expect(page).not.toHaveURL(/welcome=1/);
		await page.keyboard.press("Enter");
		await practice.finish();
		await expect(baseline).toHaveCount(0);
	});
});

test.describe("a guest's result", () => {
	test("is saved to the account after logging in, once", async ({
		page,
		hudson,
		auth,
	}) => {
		auth.passwords.set("ada@example.test", {
			password: "password123",
			kind: "member",
		});
		const practice = new PracticePage(page);
		await practice.goto("mode=words&subMode=10");
		await practice.finish();
		await practice.results.getByRole("link", { name: "Log in" }).click();
		await expect(page).toHaveURL((url) => url.pathname === "/login");
		expect(new URL(page.url()).searchParams.get("callbackURL")).toBe(
			"/typing/practice",
		);

		const saved = hudson.next("POST", "/result");
		await page.getByLabel("Email").fill("ada@example.test");
		await page.getByLabel("Password").fill("password123");
		await page.getByRole("button", { name: "Login", exact: true }).click();
		await expect(page).toHaveURL((url) => url.pathname === "/typing/practice");
		expect((await saved).body).toMatchObject({
			mode: "WORDS",
			submode: 10,
			accuracy: 100,
		});
		// Key stats were kept separately and are merged, not sent twice.
		expect((await saved).body.keyStats).toBeUndefined();
		await expect(
			new Shell(page).toast("Your last test was saved to your profile"),
		).toBeVisible();
		const merged = await hudson.next("POST", "/stats/me/merge", { past: true });
		expect(merged.body).toMatchObject({ language: "english" });

		await page.reload();
		await practice.ready();
		await page.waitForTimeout(500);
		expect(hudson.calls("POST", "/result")).toHaveLength(1);
	});

	test("sharing saves it as a guest, without an account", async ({
		page,
		hudson,
		auth,
	}) => {
		await stubShareCards(page);
		const practice = new PracticePage(page);
		await practice.goto("mode=words&subMode=10");
		await practice.finish();
		const saved = hudson.next("POST", "/result");
		await practice.results.getByRole("button", { name: "Share" }).click();
		expect((await saved).body).toMatchObject({ shared: true, mode: "WORDS" });
		expect(auth.calls("sign-in/anonymous")).toHaveLength(1);
		await expect(page.getByRole("dialog").getByTestId("share-link")).toHaveText(
			new RegExp(`/result/${savedResult().id}$`),
		);
		// It's no longer waiting to be saved on sign-in.
		const pending = await page.evaluate(() =>
			Object.keys(localStorage).filter((k) => /pending/i.test(k)),
		);
		expect(pending).toEqual([]);
	});
});

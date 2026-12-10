import { GRACE } from "../../fixtures/people";
import { DAILY_TEXT, dailyToday } from "../../fixtures/practice";
import { PracticePage } from "../../pages/practice";
import { expect, test } from "../../support/test";

/** A guest whose history says "z" and "v" are much weaker than other keys. */
async function seedWeakKeys(page: import("@playwright/test").Page) {
	await page.addInitScript(() => {
		const keyStats: Record<string, number[]> = {};
		for (const l of "abcdefghijklmnopqrstuvwxyz") {
			keyStats[l] =
				l === "z" || l === "v" ? [200, 40, 64000, 200] : [200, 3, 32000, 200];
		}
		localStorage.setItem(
			"keys-weakness-english",
			JSON.stringify({ keyStats, bigramStats: {} }),
		);
	});
}

test.describe("practice modes", () => {
	test("the rail lists every mode, typing test first and current", async ({
		page,
	}) => {
		const practice = new PracticePage(page);
		await practice.goto();
		const modes = practice.modes.getByRole("button");
		await expect(modes).toHaveText([
			/Typing test/,
			/Daily/,
			/Adaptive/,
			/Drills/,
			/Lessons/,
			/Real text/,
			/Your text/,
		]);
		await expect(modes.first()).toHaveAttribute("aria-current", "page");
		await practice.mode(/Adaptive/).click();
		await expect(page).toHaveURL(/kind=adaptive/);
		await expect(practice.mode(/Adaptive/)).toHaveAttribute(
			"aria-current",
			"page",
		);
		await practice.mode(/Typing test/).click();
		await expect(page).not.toHaveURL(/kind=/);
	});

	test("the typing test explains it counts toward bests", async ({ page }) => {
		const practice = new PracticePage(page);
		await practice.goto();
		await expect(practice.card("Typing test")).toContainText(
			"count toward your personal bests and the leaderboard",
		);
	});

	test("adaptive practice leans toward weak keys and marks them", async ({
		page,
	}) => {
		await seedWeakKeys(page);
		const practice = new PracticePage(page);
		await practice.goto("kind=adaptive");
		const coach = practice.card("This round");
		await expect(coach.locator("kbd", { hasText: /^z$/ })).toBeVisible();
		await expect(coach.locator("kbd", { hasText: /^v$/ })).toBeVisible();
		const words = await practice.wordList();
		const share =
			words.filter((w) => /[zv]/.test(w)).length / Math.max(1, words.length);
		// Plain common words contain z or v roughly one time in ten.
		expect(share).toBeGreaterThan(0.25);
		await expect(page.locator("[data-targets]")).toHaveCount(1);
	});

	test("adaptive practice for a signed-out newcomer says it's still learning", async ({
		page,
	}) => {
		const practice = new PracticePage(page);
		await practice.goto("kind=adaptive");
		await expect(practice.card("This round")).toContainText(
			"Learning your keys",
		);
	});

	test("row drills use only the row; picked keys drill exactly those", async ({
		page,
	}) => {
		const practice = new PracticePage(page);
		await practice.goto();
		await practice.mode(/Drills/).click();
		await expect(page).toHaveURL(/kind=drill/);
		await page.getByRole("button", { name: /Home row/ }).click();
		await expect(page).toHaveURL(/drill=home/);
		await expect(
			page.getByRole("button", { name: "Drill", exact: true }),
		).toHaveText(/home row/);
		await expect
			.poll(async () =>
				(await practice.wordList()).every((w) => /^[asdfghjkl]+$/.test(w)),
			)
			.toBe(true);
		expect(await practice.wordList()).toHaveLength(30);
		// Length and extras don't apply to drills.
		await expect(practice.numbers).toBeHidden();

		await page.getByRole("button", { name: /Pick keys/ }).click();
		await page.getByLabel("Keys to drill").fill("xq");
		await page.getByLabel("Keys to drill").press("Enter");
		await expect(page).toHaveURL(/keys=xq/);
		await expect
			.poll(async () =>
				(await practice.wordList()).every((w) => /[xq]/.test(w)),
			)
			.toBe(true);
	});

	test("picked keys are cleaned to at most eight distinct letters", async ({
		page,
	}) => {
		const practice = new PracticePage(page);
		await practice.goto("kind=drill&drill=keys");
		const keys = page.getByLabel("Keys to drill");
		await keys.fill("AAb1c-defghijk");
		await expect(keys).toHaveValue("abcdefgh");
	});

	test("a lesson unlocks the next letter once the letters are comfortable", async ({
		page,
	}) => {
		await page.addInitScript(() => {
			if (localStorage.getItem("keys-lesson-english")) return;
			const keys: Record<string, number[]> = {};
			for (const l of "eaitsr") keys[l] = [60, 1, 100];
			localStorage.setItem(
				"keys-lesson-english",
				JSON.stringify({ unlocked: 6, keys }),
			);
		});
		const practice = new PracticePage(page);
		await practice.goto("kind=lesson");
		const lesson = practice.card("Lesson");
		await expect(lesson.getByText(/6\s+letters unlocked/)).toBeVisible();
		const words = await practice.wordList();
		expect(words).toHaveLength(25);
		expect(new Set(words.join("")).size).toBeLessThanOrEqual(6);

		await practice.type(await practice.text(), 20);
		await expect(practice.results).toBeVisible();
		await expect(page.getByText(/New letter unlocked/)).toBeVisible();
		await page.keyboard.press("Escape");
		await expect(lesson.getByText(/7\s+letters unlocked/)).toBeVisible();
	});

	test("real text shows a passage and its book", async ({ page }) => {
		const practice = new PracticePage(page);
		await practice.goto("kind=text&passage=short");
		const passage = practice.card("Passage");
		await expect(
			passage.getByText(/Austen|Doyle|Shelley|Carroll|Twain|Dickens/),
		).toBeVisible();
		const words = await practice.wordList();
		expect(words.length).toBeGreaterThanOrEqual(12);
		expect(words.length).toBeLessThanOrEqual(30);
		expect(words.join(" ")).toMatch(/[A-Z]/);
		await expect(practice.numbers).toBeHidden();
		await page.getByRole("button", { name: "Passage length" }).click();
		await page.getByRole("menuitemradio", { name: /long/ }).click();
		await expect(page).toHaveURL(/passage=long/);
		await expect
			.poll(async () => (await practice.wordList()).length)
			.toBeGreaterThan(30);
	});

	test("your text: paste it, practise it, and it's remembered", async ({
		page,
	}) => {
		const practice = new PracticePage(page);
		await page.goto("/typing/practice?kind=custom");
		await page.getByRole("button", { name: "Edit text" }).click();
		const dialog = page.getByRole("dialog", { name: "Your text" });
		const area = dialog.getByLabel("Text to practice");
		await area.fill("one two");
		await expect(dialog.getByText("2 words")).toBeVisible();
		await expect(
			dialog.getByRole("button", { name: "Practice this text" }),
		).toBeDisabled();
		await area.fill("“Curly” quotes—and dashes\nbecome plain");
		await expect(dialog.getByText(/^5 words/)).toBeVisible();
		await dialog.getByRole("button", { name: "Practice this text" }).click();
		await expect(dialog).toBeHidden();
		await expect
			.poll(() => practice.text())
			.toBe('"Curly" quotes-and dashes become plain');

		await page.reload();
		await practice.ready();
		expect(await practice.text()).toBe(
			'"Curly" quotes-and dashes become plain',
		);
	});

	test("the daily challenge types today's shared text", async ({
		page,
		hudson,
	}) => {
		const practice = new PracticePage(page);
		await practice.goto("kind=daily");
		await expect(page.getByText("Today's daily challenge")).toBeVisible();
		expect(await practice.text()).toBe(DAILY_TEXT);
		const board = page.getByRole("region", { name: "Daily challenge" });
		await expect(
			board.getByRole("list", { name: "Today's top typists" }),
		).toContainText(GRACE.displayName);
		await expect(board).toContainText("Only your first run counts.");
		// The countdown waits until today's is played.
		await expect(board.getByRole("timer")).toHaveCount(0);
		expect(hudson.calls("GET", "/daily/today")[0].query.get("language")).toBe(
			"english",
		);
	});

	test("a guest's daily run counts toward a streak on this device", async ({
		page,
	}) => {
		const practice = new PracticePage(page);
		await practice.goto("kind=daily");
		await practice.finish();
		await expect(
			page.getByRole("link", {
				name: /^Daily challenge: 1-day streak, done for today/,
			}),
		).toBeVisible();
		// The report has no next lap or retry: it counts down to tomorrow's.
		const report = page.getByRole("region", { name: "Test results" });
		await expect(
			report.getByRole("timer", { name: "Time until the next daily" }),
		).toHaveText(/^\d\d:\d\d:\d\d$/);
		await expect(report).toContainText(
			"Come back tomorrow for a 2-day streak.",
		);
		await expect(
			report.getByRole("link", { name: "Full board" }),
		).toHaveAttribute("href", "/daily");
		await expect(
			report.getByRole("link", { name: "Free practice" }),
		).toHaveAttribute("href", "/typing/practice");
		for (const name of ["Next lap", "Retry same text", "Drill weak keys"])
			await expect(report.getByRole("button", { name })).toHaveCount(0);
		await expect(report).not.toContainText("next lap");
		// The side panel doesn't repeat the countdown.
		await expect(
			page.getByRole("region", { name: "Daily challenge" }).getByRole("timer"),
		).toHaveCount(0);

		// Enter doesn't start another run of today's text.
		await page.keyboard.press("Enter");
		await page.keyboard.press("Escape");
		await expect(report).toBeVisible();
	});

	test.describe("signed in", () => {
		test.use({ account: "member" });

		test("the daily board shows your place after your first run", async ({
			page,
			hudson,
		}) => {
			hudson.get(
				"/daily/today",
				dailyToday({ me: { attempts: 1, rank: 2, wpm: 97, accuracy: 98 } }),
			);
			const practice = new PracticePage(page);
			await practice.goto("kind=daily");
			await expect(
				page.getByRole("region", { name: "Daily challenge" }),
			).toContainText("#2 of 3 (97 wpm)");
		});
	});
});

test.describe("the Today card", () => {
	test("a guest sees this session's tests and is asked to sign in", async ({
		page,
	}) => {
		const practice = new PracticePage(page);
		await practice.goto("mode=words&subMode=10");
		await expect(practice.today).toContainText("0 tests this session");
		await practice.finish();
		// The rail shrinks to icons on the report; it's back for the next lap.
		await expect(practice.today).toBeHidden();
		await page.keyboard.press("Enter");
		await expect(practice.today).toContainText("1 test this session");
		await expect(
			practice.today.getByRole("link", { name: "Sign in" }),
		).toBeVisible();
	});

	test.describe("signed in", () => {
		test.use({ account: "member" });

		test("shows today's minutes, tests and streak from the account", async ({
			page,
		}) => {
			const practice = new PracticePage(page);
			await practice.goto();
			await expect(practice.today).toContainText("2 / 15 min");
			await expect(practice.today).toContainText("4 tests");
			await expect(practice.today).toContainText(/6\s*days streak/);
		});
	});
});

test.describe("the session panel", () => {
	test("tracks laps, the session best and keys to watch", async ({ page }) => {
		const practice = new PracticePage(page);
		await practice.goto("mode=words&subMode=10");
		await practice.finish();
		await page.keyboard.press("Enter");
		await practice.ready();
		await practice.type("#");
		await page.keyboard.press("Backspace");
		await practice.type(await practice.text());
		await expect(practice.results).toBeVisible();
		const session = practice.card("This session");
		await expect(
			session
				.getByRole("list", { name: "WPM of each lap this session" })
				.getByRole("listitem"),
		).toHaveCount(2);
		await expect(session.getByText("laps")).toBeVisible();
		await expect(session).toContainText(/laps\s*2/);
		await expect(practice.card("Keys to watch")).toBeVisible();
	});

	test.describe("signed in", () => {
		test.use({ account: "member" });

		test("compares with the personal best for this test", async ({ page }) => {
			const practice = new PracticePage(page);
			await practice.goto();
			await expect(practice.card("Best · 30s · english")).toContainText("92");
			await practice.pickLength("15 seconds");
			await expect(practice.card("Best · 15s · english")).toContainText(
				"No result for this test yet",
			);
		});
	});
});

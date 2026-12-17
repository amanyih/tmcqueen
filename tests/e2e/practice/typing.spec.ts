import { PracticePage } from "../../pages/practice";
import { expect, test } from "../../support/test";

test.describe("typing a test", () => {
	test("a words test shows the lap report when the last word is typed", async ({
		page,
	}) => {
		const practice = new PracticePage(page);
		await practice.goto("mode=words");
		const text = await practice.text();
		expect(text.split(" ")).toHaveLength(25);

		// Two whole words, whatever their length (the words are random).
		const start = `${text.split(" ").slice(0, 2).join(" ")} `;
		await expect(page.getByText("0/25")).toBeVisible();
		await practice.type(start);
		await expect(page.getByText("2/25")).toBeVisible();
		await expect(practice.progress).toHaveAttribute("aria-valuenow", "8");
		await practice.type(text.slice(start.length));

		await expect(practice.results).toBeVisible();
		await expect(
			practice.results.getByText("accuracy", { exact: true }),
		).toBeVisible();
		await expect(practice.results.getByText("100%").first()).toBeVisible();
		await expect(practice.results.getByText("weak keys")).toBeVisible();
		await expect(
			practice.results.getByRole("img", { name: /speed for each second/ }),
		).toBeVisible();
		await expect(practice.results.locator("output")).toContainText(
			/Test finished: \d+ words per minute, 100% accuracy/,
		);
		await expect(practice.input).toHaveCount(0);
	});

	test("the HUD shows live speed and accuracy once typing starts", async ({
		page,
	}) => {
		const practice = new PracticePage(page);
		await practice.goto("mode=words");
		const hud = practice.test;
		await expect(hud.getByText("wpm")).toBeVisible();
		await expect(hud).toContainText("–");
		const text = await practice.text();
		await practice.type(`${text.split(" ")[0]} x`);
		await expect(hud).not.toContainText("100%");
		await expect(hud).toContainText(/\d+%/);
	});

	test("a mistake is marked, and backspace corrects it", async ({ page }) => {
		const practice = new PracticePage(page);
		await practice.goto("mode=words");
		const first = (await practice.text()).split(" ")[0];

		await practice.type("#");
		await expect(practice.letters(0, "incorrect")).toHaveCount(1);
		await page.keyboard.press("Backspace");
		await expect(
			page.locator("[data-word] [data-status=incorrect]"),
		).toHaveCount(0);
		await practice.type(first);
		await expect(practice.letters(0, "correct")).toHaveCount(
			Array.from(first).length,
		);
	});

	test("ctrl+backspace deletes a word; tab then enter restarts", async ({
		page,
	}) => {
		const practice = new PracticePage(page);
		await practice.goto("mode=words");
		const text = await practice.text();
		const [first, second] = text.split(" ");
		await practice.type(`${first} ${second.slice(0, 2)}x`);
		await page.keyboard.press("Control+Backspace");
		// The partial second word is gone; the first word stays.
		await expect(practice.letters(2, "pending")).toHaveCount(
			Array.from(second).length,
		);
		await expect(practice.letters(0, "correct")).toHaveCount(
			Array.from(first).length,
		);
		// At a word start it removes the previous word too.
		await page.keyboard.press("Control+Backspace");
		await expect(page.locator("[data-word] [data-status=correct]")).toHaveCount(
			0,
		);

		await practice.type(first.slice(0, 2));
		await page.keyboard.press("Tab");
		await page.keyboard.press("Enter");
		await expect.poll(() => practice.text()).not.toBe(text);
	});

	test("escape starts a new round with fresh words", async ({ page }) => {
		const practice = new PracticePage(page);
		await practice.goto("mode=words");
		const before = await practice.text();
		await practice.type(before.slice(0, 3));
		await page.keyboard.press("Escape");
		await expect.poll(() => practice.text()).not.toBe(before);
		await expect(page.locator("[data-word] [data-status=correct]")).toHaveCount(
			0,
		);
	});

	test("the restart button starts over with new words", async ({ page }) => {
		const practice = new PracticePage(page);
		await practice.goto("mode=words");
		const before = await practice.text();
		await practice.type(before.slice(0, 5));
		await page.getByRole("button", { name: "Restart test" }).click();
		await expect.poll(() => practice.text()).not.toBe(before);
		await expect(page.getByText("0/25")).toBeVisible();
	});

	test("focus comes back to the text after clicking elsewhere", async ({
		page,
	}) => {
		const practice = new PracticePage(page);
		await practice.goto("mode=words");
		await page.locator("main").click({ position: { x: 5, y: 5 } });
		await expect(page.getByText("Click here or start typing")).toBeVisible();

		const first = (await practice.text())[0];
		await page.keyboard.press(first);
		await expect(practice.input).toBeFocused();
		await page.keyboard.press(first);
		await expect(practice.letters(0, "correct")).toHaveCount(1);
	});

	test("a timed test ends on the clock and keeps refilling words", async ({
		page,
	}) => {
		// Runs a real 15-second clock: slow under a loaded parallel run.
		test.slow();
		const practice = new PracticePage(page);
		await practice.goto("subMode=15");
		await expect(page.getByText("15s", { exact: true })).toBeVisible();
		const initial = await practice.words.count();
		// Reaching the last 40 loaded words loads more.
		const text = await practice.text();
		await practice.type(`${text.split(" ").slice(0, 25).join(" ")} `);
		await expect.poll(() => practice.words.count()).toBeGreaterThan(initial);

		await expect(practice.results).toBeVisible({ timeout: 25_000 });
		await expect(
			practice.results.locator("dl").getByText("15s", { exact: true }),
		).toBeVisible();
	});

	test("the clock only starts with the first key", async ({ page }) => {
		const practice = new PracticePage(page);
		await practice.goto("subMode=15");
		await page.waitForTimeout(1500);
		await expect(page.getByText("15s", { exact: true })).toBeVisible();
		await practice.type((await practice.text()).slice(0, 2));
		await expect(page.getByText(/^1[34]s$/)).toBeVisible({ timeout: 4000 });
	});
});

test.describe("the lap report", () => {
	test("retry replays the same text; next lap and esc load new text", async ({
		page,
	}) => {
		const practice = new PracticePage(page);
		await practice.goto("mode=words&subMode=10");
		const text = await practice.text();
		await practice.finish();

		await page.getByRole("button", { name: "Retry same text" }).click();
		await expect(practice.input).toBeFocused();
		await expect.poll(() => practice.text()).toBe(text);

		await practice.finish();
		await page.getByRole("button", { name: "Next lap" }).click();
		await expect(practice.results).toBeHidden();
		await expect.poll(() => practice.text()).not.toBe(text);

		await practice.finish();
		await page.keyboard.press("Escape");
		await expect(practice.results).toBeHidden();
	});

	test("a stray space does nothing; enter moves on", async ({ page }) => {
		const practice = new PracticePage(page);
		await practice.goto("mode=words&subMode=10");
		await practice.type(`${await practice.text()} `);
		await expect(practice.results).toBeVisible();
		await page.keyboard.press("Space");
		await page.waitForTimeout(400);
		await expect(practice.results).toBeVisible();
		await page.keyboard.press("Enter");
		await expect(practice.results).toBeHidden();
		await expect(practice.input).toBeFocused();
	});

	test("drill weak keys turns the missed keys into a drill", async ({
		page,
	}) => {
		const practice = new PracticePage(page);
		await practice.goto("mode=words&subMode=10");
		const text = await practice.text();
		// Miss the first letter of the text once.
		await practice.type(`#`);
		await page.keyboard.press("Backspace");
		await practice.type(text);
		await expect(practice.results).toBeVisible();
		await practice.results
			.getByRole("button", { name: "Drill weak keys" })
			.click();
		await expect(page).toHaveURL(/kind=drill&drill=keys&keys=/);
	});

	test("copies a one-line summary", async ({ page, context }) => {
		await context.grantPermissions(["clipboard-read", "clipboard-write"]);
		const practice = new PracticePage(page);
		await practice.goto("mode=words&subMode=10");
		await practice.finish();
		await practice.results.getByRole("button", { name: "Copy result" }).click();
		await expect(
			page.locator("[data-sonner-toast]").filter({ hasText: "Result copied" }),
		).toBeVisible();
		const copied = await page.evaluate(() => navigator.clipboard.readText());
		expect(copied).toMatch(
			/^\d+ wpm · 100% accuracy · 10 words · english — Keys$/,
		);
	});

	test("a guest is asked to log in or sign up to keep the result", async ({
		page,
	}) => {
		const practice = new PracticePage(page);
		await practice.goto("mode=words&subMode=10");
		await practice.finish();
		await expect(
			practice.results.getByRole("link", { name: "Log in" }),
		).toHaveAttribute("href", "/login?callbackURL=/typing/practice");
		await expect(
			practice.results.getByRole("link", { name: "sign up" }),
		).toHaveAttribute("href", "/signup?callbackURL=/typing/practice");
		// It's kept until they do.
		const pending = await page.evaluate(() =>
			Object.keys(localStorage).filter((k) => /pending/i.test(k)),
		);
		expect(pending.length).toBeGreaterThan(0);
	});
});

test.describe("other scripts", () => {
	test("search a language by its own name and type right-to-left Arabic", async ({
		page,
	}) => {
		const practice = new PracticePage(page);
		await practice.goto("mode=words&subMode=25");
		await practice.pickLanguage(/Arabic/, "عرب");
		await expect(page).toHaveURL(/language=arabic/);
		// The text, not the picker's Arabic entry (it may still be closing).
		await expect(
			page
				.getByRole("region", { name: "Typing test" })
				.locator('[dir="rtl"][lang="ar"]'),
		).toBeVisible();
		await expect(
			practice.words.filter({ hasText: /[؀-ۿ]/ }).first(),
		).toBeVisible();

		const words = await practice.wordList();
		await practice.insert(`${words.slice(0, 3).join(" ")} `);
		await expect(page.getByText("100%").first()).toBeVisible();
	});

	test("Hindi words with vowel signs type key by key", async ({ page }) => {
		const practice = new PracticePage(page);
		await practice.goto("mode=words&subMode=10&language=hindi");
		await expect(page.locator('[lang="hi"]')).toBeVisible();
		const words = await practice.wordList();
		expect(words.join("")).toMatch(/[ऀ-ॿ]/);
		await practice.insert(words.join(" "));
		await expect(practice.results).toBeVisible();
		await expect(practice.results).toContainText("100%");
	});
});

test("the practice page has no accessibility violations", async ({
	page,
	a11y,
}) => {
	const practice = new PracticePage(page);
	await practice.goto();
	await a11y.check();
});

test("the lap report has no accessibility violations", async ({
	page,
	a11y,
}) => {
	const practice = new PracticePage(page);
	await practice.goto("mode=words&subMode=10");
	await practice.finish();
	await a11y.check(practice.results);
});

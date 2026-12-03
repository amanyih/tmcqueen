import { configuration } from "../../fixtures/account";
import { PracticePage } from "../../pages/practice";
import { expect, test } from "../../support/test";

test.describe("test settings", () => {
	test("length, extras and language update the URL together", async ({
		page,
	}) => {
		const practice = new PracticePage(page);
		await practice.goto();
		await expect(practice.length).toHaveText(/for 30 seconds/);

		await practice.pickLength("25 words");
		await expect(page).toHaveURL(/mode=words/);
		await expect(practice.length).toHaveText(/25 words/);
		await practice.pickLength("50 words");
		await expect(page).toHaveURL(/mode=words&subMode=50/);
		await expect(page.getByText("0/50")).toBeVisible();

		await practice.punctuation.click();
		await practice.numbers.click();
		await expect(page).toHaveURL(/punctuation=true/);
		await expect(page).toHaveURL(/numbers=true/);
		await expect(practice.numbers).toHaveAttribute("aria-pressed", "true");
		await expect(
			practice.words.filter({ hasText: /\d/ }).first(),
		).toBeVisible();

		await practice.pickLanguage(/Amharic/);
		await expect(page).toHaveURL(/language=amharic/);
		await expect(practice.language).toHaveText(/Amharic/);
		await expect(
			practice.words.filter({ hasText: /[ሀ-፿]/ }).first(),
		).toBeVisible();

		// Back to the default length drops it from the URL.
		await practice.pickLength("30 seconds");
		await expect(page).toHaveURL(/^[^?]*\?(?!.*mode=)(?!.*subMode=)/);
		await expect(practice.length).toHaveText(/for 30 seconds/);
	});

	test("punctuation adds capitals and marks to the text", async ({ page }) => {
		const practice = new PracticePage(page);
		await practice.goto("mode=words&subMode=50&punctuation=true");
		await expect(practice.punctuation).toHaveAttribute("aria-pressed", "true");
		expect(await practice.text()).toMatch(/[.,;:!?'"]/);
	});

	test("changing a setting mid-test starts a fresh round", async ({ page }) => {
		const practice = new PracticePage(page);
		await practice.goto("mode=words");
		const before = await practice.text();
		await practice.type(before.slice(0, 4));
		await practice.pickLength("50 words");
		await expect(page.getByText("0/50")).toBeVisible();
		await expect(page.locator("[data-word] [data-status=correct]")).toHaveCount(
			0,
		);
	});

	test("settings from a shared URL are applied", async ({ page }) => {
		const practice = new PracticePage(page);
		await practice.goto("mode=words&subMode=100&language=spanish&numbers=true");
		await expect(practice.length).toHaveText(/100 words/);
		await expect(practice.language).toHaveText(/Spanish/);
		await expect(practice.numbers).toHaveAttribute("aria-pressed", "true");
		await expect(page.getByText("0/100")).toBeVisible();
	});

	test("nonsense in the URL falls back to the defaults", async ({ page }) => {
		const practice = new PracticePage(page);
		await practice.goto("mode=words&subMode=99999&language=klingon");
		await expect(practice.length).toHaveText(/25 words/);
		await expect(practice.language).toHaveText(/English/);
	});

	test("custom lengths beyond the presets", async ({ page }) => {
		const practice = new PracticePage(page);
		await practice.goto();
		let dialog = await practice.customLength();
		await dialog.getByRole("button", { name: "60 minutes" }).click();
		await expect(dialog.getByText("That's 60 minutes.")).toBeVisible();
		await dialog.getByLabel("Duration").fill("7");
		await dialog.getByRole("button", { name: "Use this length" }).click();
		await expect(page).toHaveURL(/subMode=420/);
		await expect(practice.length).toHaveText(/for 7 minutes/);
		await expect(page.getByText("7:00")).toBeVisible();
		// A custom length is listed in the menu while it's in use.
		await practice.length.click();
		await expect(
			page.getByRole("menuitemradio", { name: "7 minutes" }),
		).toHaveAttribute("aria-checked", "true");
		await page.keyboard.press("Escape");

		dialog = await practice.customLength();
		await dialog.getByRole("radio", { name: "Fixed distance" }).click();
		await dialog.getByLabel("Words").fill("2000");
		await expect(dialog.getByText("Between 5 and 1000 words.")).toBeVisible();
		await expect(
			dialog.getByRole("button", { name: "Use this length" }),
		).toBeDisabled();
		await dialog.getByLabel("Words").fill("333");
		await dialog.getByRole("button", { name: "Use this length" }).click();
		await expect(page).toHaveURL(/mode=words&subMode=333/);
		await expect(page.getByText("0/333")).toBeVisible();
	});

	test("a timed custom length can't go past an hour", async ({ page }) => {
		const practice = new PracticePage(page);
		await practice.goto();
		const dialog = await practice.customLength();
		// From 30 seconds, the dialog opens in seconds.
		await expect(dialog.getByRole("radio", { name: "seconds" })).toBeChecked();
		await dialog.getByLabel("Duration").fill("3601");
		await expect(
			dialog.getByText("Between 5 seconds and 60 minutes."),
		).toBeVisible();
		await expect(
			dialog.getByRole("button", { name: "Use this length" }),
		).toBeDisabled();
	});
});

test.describe("keyboard guide", () => {
	test("shows the next key and finger, and follows the text", async ({
		page,
	}) => {
		const practice = new PracticePage(page);
		await practice.goto("mode=words&subMode=10");
		await expect(practice.guide).toBeVisible();
		const text = await practice.text();
		await expect(practice.guide).toHaveAttribute(
			"data-next-key",
			text[0].toLowerCase(),
		);
		await practice.type(text[0]);
		await expect(practice.guide).toHaveAttribute(
			"data-next-key",
			text[1].toLowerCase(),
		);
		await expect(practice.guide).not.toHaveAttribute("data-finger", "");
	});

	test("can be hidden from the HUD, toggled with Ctrl+K, and stays as left", async ({
		page,
	}) => {
		const practice = new PracticePage(page);
		await practice.goto("mode=words&subMode=10");
		await page.getByRole("button", { name: "Hide keyboard" }).first().click();
		await expect(practice.guide).toHaveCount(0);
		await practice.input.focus();
		await page.keyboard.press("Control+k");
		await expect(practice.guide).toBeVisible();
		await page.keyboard.press("Control+k");
		await expect(practice.guide).toHaveCount(0);
		await page.reload();
		await practice.ready();
		await expect(practice.guide).toHaveCount(0);
		await expect(
			page.getByRole("button", { name: "Show keyboard" }),
		).toBeVisible();
	});

	test("isn't shown for languages without a keyboard layout", async ({
		page,
	}) => {
		const practice = new PracticePage(page);
		await practice.goto("mode=words&subMode=10");
		await expect(practice.guide).toBeVisible();
		await practice.pickLanguage(/Hindi/);
		await practice.ready();
		await expect(practice.guide).toHaveCount(0);
	});
});

test.describe("signed in", () => {
	test.use({ account: "member" });

	test("starts on the account's default test", async ({ page, hudson }) => {
		hudson.state.config = configuration({ mode: "WORDS", words: 50 });
		const practice = new PracticePage(page);
		await practice.goto();
		await expect(page).toHaveURL(/mode=words&subMode=50/);
		await expect(practice.length).toHaveText(/50 words/);
	});

	test("a test picked in the URL wins over the account default", async ({
		page,
		hudson,
	}) => {
		hudson.state.config = configuration({ mode: "WORDS", words: 50 });
		const practice = new PracticePage(page);
		await practice.goto("subMode=60");
		await expect(practice.length).toHaveText(/for 1 minute/);
		await expect(page).not.toHaveURL(/subMode=50/);
	});
});

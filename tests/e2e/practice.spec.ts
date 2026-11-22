import { expect, type Page, test } from "@playwright/test";
import { HUDSON_URL, originHeaders, requireHudson } from "./env";

const input = (page: Page) => page.getByLabel("Typing practice input");

/** The text currently displayed in the test (nbsp spacers → spaces). */
async function displayedText(page: Page) {
	const words = await page.locator("[data-word]").allTextContents();
	return words.join("").replace(/ /g, " ");
}

async function typeText(page: Page, text: string) {
	await input(page).focus();
	await page.keyboard.type(text, { delay: 5 });
}

test.describe("practice", () => {
	test("settings update the URL together and stay valid", async ({ page }) => {
		const errors: string[] = [];
		page.on("pageerror", (e) => errors.push(e.message));
		await page.goto("/typing/practice");

		await page.getByRole("radio", { name: "Words" }).click();
		await expect(page).toHaveURL(/mode=words/);
		await expect(page.getByRole("radio", { name: "25" })).toHaveAttribute(
			"data-state",
			"on",
		);

		await page.getByRole("radio", { name: "50" }).click();
		await expect(page).toHaveURL(/mode=words&subMode=50/);

		await page.getByRole("button", { name: "Punctuation" }).click();
		await page.getByRole("button", { name: "Numbers" }).click();
		await expect(page).toHaveURL(/punctuation=true/);
		await expect(page).toHaveURL(/numbers=true/);

		await page.getByRole("combobox", { name: "Language" }).click();
		await page.getByRole("option", { name: "Amharic" }).click();
		await expect(page).toHaveURL(/language=amharic/);
		await expect(page.getByRole("combobox", { name: "Language" })).toHaveText(
			/Amharic/,
		);
		// Numbers are on, so some tokens are digits; Amharic words must appear.
		await expect(
			page.locator("[data-word]").filter({ hasText: /[ሀ-፿]/ }).first(),
		).toBeVisible();

		await page.getByRole("radio", { name: "Time" }).click();
		await expect(page).toHaveURL(/^[^?]*\?(?!.*mode=)(?!.*subMode=)/);
		expect(errors).toEqual([]);
	});

	test("a words test shows results when the last word is typed", async ({
		page,
	}) => {
		await page.goto("/typing/practice?mode=words");
		await expect(page.locator("[data-word]").first()).not.toBeEmpty();
		const text = await displayedText(page);
		expect(text.split(" ")).toHaveLength(25);

		await typeText(page, text.slice(0, 10));
		await expect(page.getByText(/^\d+\/25$/)).toBeVisible();
		await typeText(page, text.slice(10));

		const dialog = page.getByRole("dialog");
		await expect(dialog).toBeVisible();
		await expect(dialog.getByText("Accuracy")).toBeVisible();
		await expect(dialog.getByText("100%").first()).toBeVisible();
		await expect(dialog.getByText(/Log in/)).toBeVisible();
	});

	test("backspace corrects mistakes", async ({ page }) => {
		await page.goto("/typing/practice?mode=words");
		await expect(page.locator("[data-word]").first()).not.toBeEmpty();
		const first = (await displayedText(page)).split(" ")[0];

		await typeText(page, "#");
		await expect(page.locator(".text-destructive").first()).toBeVisible();
		await page.keyboard.press("Backspace");
		await expect(page.locator("[data-word] .text-destructive")).toHaveCount(0);
		await typeText(page, first);
		await expect(page.locator("[data-word='0'] .text-success")).toHaveCount(
			Array.from(first).length,
		);
	});

	test("a timed test ends on the clock and keeps refilling words", async ({
		page,
	}) => {
		await page.goto("/typing/practice?subMode=15");
		await expect(page.locator("[data-word]").first()).not.toBeEmpty();
		const initialWords = await page.locator("[data-word]").count();

		const text = await displayedText(page);
		await typeText(page, text.slice(0, 200));
		await expect
			.poll(() => page.locator("[data-word]").count())
			.toBeGreaterThan(initialWords);

		await expect(page.getByRole("dialog")).toBeVisible({ timeout: 20_000 });
		await expect(page.getByRole("dialog").getByText("15s")).toBeVisible();
	});

	test("focus is recovered after clicking elsewhere", async ({ page }) => {
		await page.goto("/typing/practice?mode=words");
		await expect(page.locator("[data-word]").first()).not.toBeEmpty();
		await page.locator("main").click({ position: { x: 5, y: 5 } });
		await expect(page.getByText("Click here or start typing")).toBeVisible();

		const first = (await displayedText(page))[0];
		await page.keyboard.press(first);
		await expect(input(page)).toBeFocused();
		await page.keyboard.press(first);
		await expect(page.locator("[data-word='0'] .text-success")).toHaveCount(1);
	});

	test("escape restarts with fresh words", async ({ page }) => {
		await page.goto("/typing/practice?mode=words");
		await expect(page.locator("[data-word]").first()).not.toBeEmpty();
		const before = await displayedText(page);
		await typeText(page, before.slice(0, 3));
		await page.keyboard.press("Escape");
		await expect.poll(() => displayedText(page)).not.toBe(before);
		await expect(page.locator("[data-word] .text-success")).toHaveCount(0);
	});
});

test.describe("with hudson", () => {
	requireHudson();
	test("signed-in results are saved to hudson", async ({ page }) => {
		const email = `e2e-practice-${Date.now()}@example.test`;
		const signup = await page.request.post("/api/auth/sign-up/email", {
			data: { email, password: "password123", name: "Saver" },
			headers: originHeaders,
		});
		expect(signup.ok()).toBe(true);

		await page.goto("/typing/practice?mode=words");
		await expect(
			page.getByRole("button", { name: "Account menu" }),
		).toBeVisible();
		await expect(page.locator("[data-word]").first()).not.toBeEmpty();
		// Human pace: hudson rejects implausible (>350 WPM) results.
		await input(page).focus();
		await page.keyboard.type(await displayedText(page), { delay: 45 });

		const dialog = page.getByRole("dialog");
		await expect(dialog.getByText("Saved to your profile.")).toBeVisible();

		const { token } = await (await page.request.get("/api/auth/token")).json();
		const backend = HUDSON_URL;
		const results = await (
			await page.request.get(`${backend}/result/me`, {
				headers: { Authorization: `Bearer ${token}` },
			})
		).json();
		expect(results.data).toHaveLength(1);
		expect(results.data[0]).toMatchObject({ mode: "WORDS", submode: 25 });
		expect(results.data[0].accuracy).toBe(100);
	});

	test("a guest's result is saved after logging in from the result", async ({
		page,
		request,
	}) => {
		// Create the account in a separate context so the page stays a guest.
		const email = `e2e-guest-${crypto.randomUUID()}@example.test`;
		const signup = await request.post("/api/auth/sign-up/email", {
			data: { email, password: "password123", name: "Guest Saver" },
			headers: originHeaders,
		});
		expect(signup.ok()).toBe(true);

		await page.goto("/typing/practice?mode=words");
		await expect(page.locator("[data-word]").first()).not.toBeEmpty();
		await input(page).focus();
		await page.keyboard.type(await displayedText(page), { delay: 45 });

		const dialog = page.getByRole("dialog");
		await dialog.getByRole("link", { name: "Log in" }).click();
		await expect(page).toHaveURL(/\/login/);
		await expect(dialog).toBeHidden();

		await page.getByLabel("Email").fill(email);
		await page.getByLabel("Password").fill("password123");
		await page.getByRole("button", { name: "Login" }).click();
		await expect(page).toHaveURL(/\/typing\/practice/);
		await expect(
			page.getByText("Your last test was saved to your profile"),
		).toBeVisible();

		const { token } = await (await page.request.get("/api/auth/token")).json();
		const results = await (
			await page.request.get(`${HUDSON_URL}/result/me`, {
				headers: { Authorization: `Bearer ${token}` },
			})
		).json();
		expect(results.data).toHaveLength(1);
		expect(results.data[0]).toMatchObject({ mode: "WORDS", submode: 25 });
	});
});

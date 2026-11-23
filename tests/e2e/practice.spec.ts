import { expect, type Page, test } from "@playwright/test";
import { HUDSON_URL, originHeaders, requireHudson } from "./env";

const input = (page: Page) => page.getByLabel("Typing practice input");
const results = (page: Page) =>
	page.getByRole("region", { name: "Test results" });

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

		const length = page.getByRole("button", { name: "Test length" });
		const pick = async (name: string) => {
			await length.click();
			await page.getByRole("menuitemradio", { name }).click();
		};

		await pick("25 words");
		await expect(page).toHaveURL(/mode=words/);
		await expect(length).toHaveText(/25 words/);

		await pick("50 words");
		await expect(page).toHaveURL(/mode=words&subMode=50/);

		await page.getByRole("button", { name: "Punctuation" }).click();
		await page.getByRole("button", { name: "Numbers" }).click();
		await expect(page).toHaveURL(/punctuation=true/);
		await expect(page).toHaveURL(/numbers=true/);
		await expect(page.getByRole("button", { name: "Numbers" })).toHaveAttribute(
			"aria-pressed",
			"true",
		);

		await page.getByRole("button", { name: "Language" }).click();
		await page.getByRole("option", { name: /Amharic/ }).click();
		await expect(page).toHaveURL(/language=amharic/);
		await expect(page.getByRole("button", { name: "Language" })).toHaveText(
			/Amharic/,
		);
		// Numbers are on, so some tokens are digits; Amharic words must appear.
		await expect(
			page.locator("[data-word]").filter({ hasText: /[ሀ-፿]/ }).first(),
		).toBeVisible();

		await pick("30 seconds");
		await expect(page).toHaveURL(/^[^?]*\?(?!.*mode=)(?!.*subMode=)/);
		await expect(length).toHaveText(/for 30 seconds/);
		expect(errors).toEqual([]);
	});

	test("search a language and type right-to-left Arabic", async ({ page }) => {
		await page.goto("/typing/practice?mode=words&subMode=25");
		await expect(page.locator("[data-word]").first()).toBeVisible();
		await page.getByRole("button", { name: "Language" }).click();
		// Native names are searchable too.
		await page.getByPlaceholder("Search languages…").fill("عرب");
		await page.getByRole("option", { name: /Arabic/ }).click();
		await expect(page).toHaveURL(/language=arabic/);
		const area = page.locator('[dir="rtl"][lang="ar"]');
		await expect(area).toBeVisible();
		await expect(
			page
				.locator("[data-word]")
				.filter({ hasText: /[\u0600-\u06FF]/ })
				.first(),
		).toBeVisible();

		const words = (await page.locator("[data-word]").allTextContents())
			.map((w) => w.replace(/\s/g, ""))
			.filter(Boolean);
		await input(page).focus();
		for (const ch of `${words.slice(0, 3).join(" ")} `) {
			await page.keyboard.insertText(ch);
		}
		await expect(page.getByText("100%").first()).toBeVisible();
	});

	test("Hindi words with vowel signs type key by key", async ({ page }) => {
		await page.goto("/typing/practice?mode=words&subMode=10&language=hindi");
		await expect(page.locator('[lang="hi"]')).toBeVisible();
		const words = (await page.locator("[data-word]").allTextContents())
			.map((w) => w.replace(/\s/g, ""))
			.filter(Boolean);
		expect(words.join("")).toMatch(/[\u0900-\u097F]/);
		await input(page).focus();
		// Keyboards send Devanagari one code point at a time (letter, then sign).
		for (const ch of Array.from(words.join(" "))) {
			await page.keyboard.insertText(ch);
		}
		await expect(results(page)).toBeVisible();
		await expect(results(page)).toContainText("100%");
	});

	test("the keyboard guide shows the next key and can be hidden", async ({
		page,
	}) => {
		await page.goto("/typing/practice?mode=words&subMode=10");
		const guide = page.getByRole("region", { name: "Keyboard guide" });
		await expect(guide).toBeVisible();
		await expect(page.locator("[data-word]").first()).toBeVisible();
		const text = await displayedText(page);
		await expect(guide).toHaveAttribute("data-next-key", text[0].toLowerCase());
		// After a letter the guide moves on, with the finger for it.
		await typeText(page, text[0]);
		await expect(guide).toHaveAttribute("data-next-key", text[1].toLowerCase());
		await expect(guide).not.toHaveAttribute("data-finger", "");

		// The HUD button hides it; Ctrl+K brings it back; the choice sticks.
		await page.getByRole("button", { name: "Hide keyboard" }).first().click();
		await expect(guide).toHaveCount(0);
		await input(page).focus();
		await page.keyboard.press("Control+k");
		await expect(guide).toBeVisible();
		await page.keyboard.press("Control+k");
		await expect(guide).toHaveCount(0);
		await page.reload();
		await expect(page.locator("[data-word]").first()).toBeVisible();
		await expect(
			page.getByRole("region", { name: "Keyboard guide" }),
		).toHaveCount(0);
		await expect(
			page.getByRole("button", { name: "Show keyboard" }),
		).toBeVisible();
	});

	test("custom lengths beyond the presets", async ({ page }) => {
		await page.goto("/typing/practice");
		const length = page.getByRole("button", { name: "Test length" });
		await length.click();
		await page.getByRole("menuitem", { name: "Custom length…" }).click();
		const dialog = page.getByRole("dialog");
		await dialog.getByRole("button", { name: "60 minutes" }).click();
		await expect(dialog.getByText("That's 60 minutes.")).toBeVisible();
		await dialog.getByLabel("Duration").fill("7");
		await dialog.getByRole("button", { name: "Use this length" }).click();
		await expect(page).toHaveURL(/subMode=420/);
		await expect(length).toHaveText(/for 7 minutes/);
		await expect(page.getByText("7:00")).toBeVisible();

		await length.click();
		await page.getByRole("menuitem", { name: "Custom length…" }).click();
		await dialog.getByRole("radio", { name: "Fixed distance" }).click();
		await dialog.getByLabel("Words").fill("2000");
		await expect(
			dialog.getByRole("button", { name: "Use this length" }),
		).toBeDisabled();
		await dialog.getByLabel("Words").fill("333");
		await dialog.getByRole("button", { name: "Use this length" }).click();
		await expect(page).toHaveURL(/mode=words&subMode=333/);
		await expect(page.getByText("0/333")).toBeVisible();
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

		const result = results(page);
		await expect(result).toBeVisible();
		await expect(result.getByText("accuracy", { exact: true })).toBeVisible();
		await expect(result.getByText("100%").first()).toBeVisible();
		await expect(result.getByRole("link", { name: "Log in" })).toBeVisible();
		await expect(result.getByText("weak keys")).toBeVisible();
		await expect(
			result.getByRole("img", { name: /speed for each second/ }),
		).toBeVisible();
		await expect(input(page)).toHaveCount(0);
	});

	test("retry replays the same text; next test and esc load new text", async ({
		page,
	}) => {
		test.setTimeout(90_000); // types three full tests
		await page.goto("/typing/practice?mode=words");
		await expect(page.locator("[data-word]").first()).not.toBeEmpty();
		const text = await displayedText(page);
		await typeText(page, text);
		await expect(results(page)).toBeVisible();

		await page.getByRole("button", { name: "Retry same text" }).click();
		await expect(input(page)).toBeFocused();
		await expect.poll(() => displayedText(page)).toBe(text);

		await typeText(page, text);
		await expect(results(page)).toBeVisible();
		// Enter moves on from the report.
		await page.keyboard.press("Enter");
		await expect(results(page)).toBeHidden();
		await expect.poll(() => displayedText(page)).not.toBe(text);

		const second = await displayedText(page);
		await typeText(page, second);
		await expect(results(page)).toBeVisible();
		await page.keyboard.press("Escape");
		await expect(results(page)).toBeHidden();
	});

	test("a stray space on the report does nothing; enter moves on", async ({
		page,
	}) => {
		await page.goto("/typing/practice?mode=words&subMode=10");
		await expect(page.locator("[data-word]").first()).not.toBeEmpty();
		await typeText(page, `${await displayedText(page)} `);
		await expect(results(page)).toBeVisible();
		// Nothing is focused, so space can't press "Next lap".
		await page.keyboard.press("Space");
		await page.waitForTimeout(400);
		await expect(results(page)).toBeVisible();
		await page.keyboard.press("Enter");
		await expect(results(page)).toBeHidden();
		await expect(input(page)).toBeFocused();
	});

	test("backspace corrects mistakes", async ({ page }) => {
		await page.goto("/typing/practice?mode=words");
		await expect(page.locator("[data-word]").first()).not.toBeEmpty();
		const first = (await displayedText(page)).split(" ")[0];

		await typeText(page, "#");
		await expect(page.locator("[data-status=incorrect]").first()).toBeVisible();
		await page.keyboard.press("Backspace");
		await expect(
			page.locator("[data-word] [data-status=incorrect]"),
		).toHaveCount(0);
		await typeText(page, first);
		await expect(
			page.locator("[data-word='0'] [data-status=correct]"),
		).toHaveCount(Array.from(first).length);
	});

	test("a timed test ends on the clock and keeps refilling words", async ({
		page,
	}) => {
		test.setTimeout(70_000);
		await page.goto("/typing/practice?subMode=15");
		await expect(page.locator("[data-word]").first()).not.toBeEmpty();
		const initialWords = await page.locator("[data-word]").count();

		// 60 words are loaded; reaching the last 40 triggers a refill. Type 25
		// words fast (no per-key delay) so it happens before the clock runs out.
		const text = await displayedText(page);
		await input(page).focus();
		await page.keyboard.type(`${text.split(" ").slice(0, 25).join(" ")} `);
		await expect
			.poll(() => page.locator("[data-word]").count())
			.toBeGreaterThan(initialWords);

		await expect(results(page)).toBeVisible({ timeout: 30_000 });
		await expect(
			results(page).locator("dl").getByText("15s", { exact: true }),
		).toBeVisible();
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
		await expect(
			page.locator("[data-word='0'] [data-status=correct]"),
		).toHaveCount(1);
	});

	test("ctrl+backspace deletes a word; tab then enter restarts", async ({
		page,
	}) => {
		await page.goto("/typing/practice?mode=words");
		await expect(page.locator("[data-word]").first()).not.toBeEmpty();
		const text = await displayedText(page);
		const [first, second] = text.split(" ");
		await typeText(page, `${first} ${second.slice(0, 2)}x`);
		await page.keyboard.press("Control+Backspace");
		// The partial second word is gone; the first word stays.
		await expect(
			page.locator("[data-word='2'] [data-status=pending]"),
		).toHaveCount(Array.from(second).length);
		await expect(
			page.locator("[data-word='0'] [data-status=correct]"),
		).toHaveCount(Array.from(first).length);
		// At a word start it removes the previous word too.
		await page.keyboard.press("Control+Backspace");
		await expect(page.locator("[data-word] [data-status=correct]")).toHaveCount(
			0,
		);

		await typeText(page, first.slice(0, 2));
		await page.keyboard.press("Tab");
		await page.keyboard.press("Enter");
		await expect.poll(() => displayedText(page)).not.toBe(text);
	});

	test("escape restarts with fresh words", async ({ page }) => {
		await page.goto("/typing/practice?mode=words");
		await expect(page.locator("[data-word]").first()).not.toBeEmpty();
		const before = await displayedText(page);
		await typeText(page, before.slice(0, 3));
		await page.keyboard.press("Escape");
		await expect.poll(() => displayedText(page)).not.toBe(before);
		await expect(page.locator("[data-word] [data-status=correct]")).toHaveCount(
			0,
		);
	});
});

test.describe("with hudson", () => {
	requireHudson();
	test("keyboard settings change the guide's layout and hands", async ({
		page,
	}) => {
		const res = await page.request.post("/api/auth/sign-up/email", {
			data: {
				email: `e2e-kb-${crypto.randomUUID()}@example.test`,
				password: "password123",
				name: "Keys Layout",
			},
			headers: originHeaders,
		});
		expect(res.ok()).toBe(true);
		await page.goto("/settings");
		const section = page.getByRole("region", { name: "Keyboard" });
		await section.getByRole("radio", { name: "Dvorak" }).click();
		await section.getByRole("switch", { name: "Hands" }).click();
		await page.goto("/typing/practice");
		const guide = page.getByRole("region", { name: "Keyboard guide" });
		// Dvorak's top row starts with ' , . p y.
		await expect(
			guide.locator('[data-key="tab"] + [data-key]'),
		).toHaveAttribute("data-key", "'");
		await expect(guide.locator("svg title")).toHaveCount(0);
	});

	test("signed-in results are saved to hudson", async ({ page }) => {
		test.setTimeout(80_000); // types a full test at human pace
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

		await expect(
			results(page).getByText("Saved to your profile."),
		).toBeVisible();

		const { token } = await (await page.request.get("/api/auth/token")).json();
		const backend = HUDSON_URL;
		const saved = await (
			await page.request.get(`${backend}/result/me`, {
				headers: { Authorization: `Bearer ${token}` },
			})
		).json();
		expect(saved.data).toHaveLength(1);
		expect(saved.data[0]).toMatchObject({ mode: "WORDS", submode: 25 });
		expect(saved.data[0].accuracy).toBe(100);
		expect(saved.data[0].wpmSeries.length).toBeGreaterThan(0);
		expect(saved.data[0].charStats).toMatchObject({ incorrect: 0 });

		// Per-key stats were stored and summed for Smart practice.
		const keys = await (
			await page.request.get(`${HUDSON_URL}/stats/me/keys`, {
				headers: { Authorization: `Bearer ${token}` },
			})
		).json();
		expect(keys.data.length).toBeGreaterThan(5);
		expect(
			keys.data.reduce(
				(sum: number, k: { attempts: number }) => sum + k.attempts,
				0,
			),
		).toBeGreaterThan(50);
		await expect(results(page).getByText("slowest letter pairs")).toBeVisible();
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

		await results(page).getByRole("link", { name: "Log in" }).click();
		await expect(page).toHaveURL(/\/login/);

		await page.getByLabel("Email").fill(email);
		await page.getByLabel("Password").fill("password123");
		await page.getByRole("button", { name: "Login" }).click();
		await expect(page).toHaveURL(/\/typing\/practice/);
		await expect(
			page.getByText("Your last test was saved to your profile"),
		).toBeVisible();

		const { token } = await (await page.request.get("/api/auth/token")).json();
		const saved = await (
			await page.request.get(`${HUDSON_URL}/result/me`, {
				headers: { Authorization: `Bearer ${token}` },
			})
		).json();
		expect(saved.data).toHaveLength(1);
		expect(saved.data[0]).toMatchObject({ mode: "WORDS", submode: 25 });
	});
});

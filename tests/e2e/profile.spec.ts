import { expect, type Page, test } from "@playwright/test";
import { HUDSON_URL, originHeaders, requireHudson } from "./env";

requireHudson();

// Requires tmcqueen + hudson dev servers.

async function signUp(page: Page, name: string) {
	const res = await page.request.post("/api/auth/sign-up/email", {
		data: {
			email: `e2e-profile-${crypto.randomUUID()}@example.test`,
			password: "password123",
			name,
		},
		headers: originHeaders,
	});
	expect(res.ok(), await res.text()).toBe(true);
	const { token } = await (await page.request.get("/api/auth/token")).json();
	return { Authorization: `Bearer ${token}` };
}

async function saveResult(
	page: Page,
	headers: Record<string, string>,
	wpm: number,
) {
	const res = await page.request.post(`${HUDSON_URL}/result`, {
		headers,
		data: {
			wpm,
			rawWpm: wpm,
			accuracy: 97,
			charactersTotal: 200,
			mode: "WORDS",
			submode: 50,
			punctuation: false,
			numbers: false,
			testLanguage: "amharic",
			keySpacing: [],
			keyDuration: [],
			duration: 40_000,
		},
	});
	expect(res.ok()).toBe(true);
}

test("saved practice defaults load when opening practice", async ({ page }) => {
	await signUp(page, "Defaults");
	await page.goto("/settings");
	await page.getByRole("radio", { name: "Words", exact: true }).click();
	await expect(page.getByText("Saved").first()).toBeVisible();
	await page.getByRole("radio", { name: "100 words" }).click();
	await expect(page.getByRole("radio", { name: "100 words" })).toHaveAttribute(
		"data-state",
		"on",
	);

	await page.goto("/typing/practice");
	await expect(page).toHaveURL(/mode=words&subMode=100/);

	// An explicit URL still wins over the saved default.
	await page.goto("/typing/practice?subMode=60");
	await expect(page.getByRole("button", { name: "Test length" })).toHaveText(
		/for 1 minute/,
	);
});

test("leaderboard filters by test and links to public profiles", async ({
	page,
}) => {
	const name = `Sprinter ${crypto.randomUUID().slice(0, 6)}`;
	const headers = await signUp(page, name);
	await saveResult(page, headers, 88);

	await page.goto("/leaderboard");
	await page.getByRole("radio", { name: "Words", exact: true }).click();
	await page.getByRole("radio", { name: "50 words" }).click();
	await page.getByRole("button", { name: "Language" }).click();
	await page.getByRole("option", { name: /Amharic/ }).click();
	const row = page.getByRole("listitem").filter({ hasText: name });
	await expect(row).toContainText(/88\s*wpm/);
	await expect(row).toContainText("you");

	await row.getByRole("link", { name }).click();
	await expect(page).toHaveURL(/\/u\/sprinter_[0-9a-f]{6}$/);
	await expect(page.getByRole("heading", { name })).toBeVisible();
	await expect(page.getByText("Accuracy Master")).toBeVisible();
});

test("profile shows stats and can be edited", async ({ page }) => {
	const headers = await signUp(page, "Editor");
	for (const wpm of [40, 55, 61]) await saveResult(page, headers, wpm);

	await page.goto("/profile");
	await expect(page.getByText("Best WPM").locator("..")).toContainText("61");
	await expect(
		page.getByRole("list", { name: "Personal bests" }),
	).toContainText("50 words");
	await expect(page.getByRole("img", { name: /WPM per test/ })).toBeVisible();

	await page.getByRole("button", { name: "Edit profile" }).click();
	await page.getByLabel("Display name").fill("Edited Racer");
	await page.getByLabel("Bio").fill("Ka-chow!");
	await page.getByRole("button", { name: "Save" }).click();
	await expect(
		page.getByRole("heading", { name: "Edited Racer" }),
	).toBeVisible();
	await expect(page.getByText("Ka-chow!")).toBeVisible();
	await expect(
		page.getByRole("button", { name: "Account menu" }),
	).toContainText("ER");
});

test("guests see public pages but no bell; signed-in users get notifications", async ({
	page,
}) => {
	await page.goto("/leaderboard");
	await expect(page.getByRole("button", { name: /Notifications/ })).toHaveCount(
		0,
	);

	const headers = await signUp(page, "Notified");
	await page.goto("/typing/practice");
	await expect(
		page.getByRole("button", { name: "Notifications" }),
	).toBeVisible();

	// Unlocking badges in another "tab" updates the bell live.
	await saveResult(page, headers, 70);
	await expect(
		page.getByRole("button", { name: /Notifications \(\d+ unread\)/ }),
	).toBeVisible();
	await page.getByRole("button", { name: /Notifications/ }).click();
	await expect(page.getByText("Badge unlocked: 50 WPM")).toBeVisible();
	await page.getByRole("button", { name: "Mark all as read" }).click();
	await expect(
		page.getByRole("button", { name: "Mark all as read" }),
	).toBeDisabled();
	await page.keyboard.press("Escape");
	await expect(
		page.getByRole("button", { name: "Notifications", exact: true }),
	).toBeVisible();

	// Clicking a notification closes the sheet and follows its link.
	await page
		.getByRole("button", { name: "Notifications", exact: true })
		.click();
	await page.getByText("Badge unlocked: 50 WPM").click();
	await expect(page.getByRole("dialog")).toBeHidden();
	await expect(page).toHaveURL(/\/profile$/);
});

import { expect, type Page, test } from "@playwright/test";
import { HUDSON_URL, originHeaders, requireHudson } from "./env";
import { latestLink } from "./mail";
import { practiceResult } from "./practice-result";

requireHudson();

// Requires tmcqueen + hudson dev servers.

async function signUp(page: Page, name: string, { verify = false } = {}) {
	const email = `e2e-profile-${crypto.randomUUID()}@example.test`;
	const res = await page.request.post("/api/auth/sign-up/email", {
		data: {
			email,
			password: "password123",
			name,
		},
		headers: originHeaders,
	});
	expect(res.ok(), await res.text()).toBe(true);
	const { token } = await (await page.request.get("/api/auth/token")).json();
	const headers = { Authorization: `Bearer ${token}` };
	// The newcomer tour would cover the page once there's a result.
	const tour = await page.request.patch(`${HUDSON_URL}/user/me/preferences`, {
		headers,
		data: { tourDone: true },
	});
	expect(tour.ok(), await tour.text()).toBe(true);
	// Only verified accounts are ranked.
	if (verify) await page.goto(await latestLink(email, /Confirm your email/));
	return headers;
}

/** Saves a result whose numbers add up, so the API's checks accept it. */
async function saveResult(
	page: Page,
	headers: Record<string, string>,
	wpm: number,
) {
	const res = await page.request.post(`${HUDSON_URL}/result`, {
		headers,
		data: practiceResult({
			wpm,
			accuracy: 97,
			mode: "WORDS",
			submode: 50,
			duration: 40_000,
			testLanguage: "amharic",
		}),
	});
	expect(res.ok(), await res.text()).toBe(true);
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
	const headers = await signUp(page, name, { verify: true });
	await saveResult(page, headers, 88);

	await page.goto("/leaderboard");
	// Retry until hydrated: an early click can land before React does.
	await expect(async () => {
		await page.getByRole("radio", { name: "Words", exact: true }).click();
		await expect(page.getByRole("button", { name: "50 words" })).toBeVisible({
			timeout: 2_000,
		});
	}).toPass({ timeout: 30_000 });
	await page.getByRole("button", { name: "50 words" }).click();
	await page.getByRole("button", { name: "Language" }).click();
	await page.getByRole("option", { name: /Amharic/ }).click();
	const row = page
		.getByRole("table", { name: "Leaderboard" })
		.getByRole("row")
		.filter({ hasText: name });
	await expect(row).toContainText("88");
	await expect(row).toContainText("you");
	// Your standing on this board.
	await expect(
		page.getByRole("region", { name: "Your standing" }),
	).toContainText(/#\d+/);

	await row.getByRole("link", { name }).click();
	// Usernames are generated (e.g. fleet_puffin_1879).
	await expect(page).toHaveURL(/\/u\/[a-z0-9_]{3,20}$/);
	await expect(page.getByRole("heading", { name })).toBeVisible();
	// Public profiles show headline numbers, not private typing data.
	await expect(page.getByText("best speed")).toBeVisible();
	await expect(page.getByText(/only visible to their owner/)).toBeVisible();
	await expect(page.getByText(/^Keyboard · /)).toHaveCount(0);
	await expect(page.getByRole("link", { name: "Full history" })).toHaveCount(0);
	await page.getByRole("tab", { name: "Badges" }).click();
	await expect(
		page.getByRole("tabpanel").getByText("Accuracy Master"),
	).toBeVisible();
});

test("profile shows stats and can be edited", async ({ page }) => {
	const headers = await signUp(page, "Editor");
	for (const wpm of [40, 55, 61]) await saveResult(page, headers, wpm);

	await page.goto("/profile");
	const identity = page.getByRole("region", { name: "Profile" });
	await expect(identity).toContainText("61");
	await expect(identity).toContainText("3");
	// Dashboard: best speed, a breakdown row and the keyboard section.
	await expect(page.getByText("best speed").locator("..")).toContainText("61");
	await expect(page.getByRole("table", { name: "By test" })).toContainText(
		"50 words",
	);
	await expect(page.getByText(/^Keyboard · /)).toBeVisible();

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
	await expect(
		page.getByRole("button", { name: /^Badge unlocked: 50 WPM/ }),
	).toBeVisible();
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
	await page.getByRole("button", { name: /^Badge unlocked: 50 WPM/ }).click();
	await expect(page.getByRole("dialog")).toBeHidden();
	await expect(page).toHaveURL(/\/profile$/);
});

test("full history sorts, filters and opens a saved lap report", async ({
	page,
}) => {
	const headers = await signUp(page, "Historian");
	for (const wpm of [42, 77, 58]) await saveResult(page, headers, wpm);

	await page.goto("/profile");
	await page.getByRole("link", { name: "Full history" }).click();
	await expect(page).toHaveURL(/\/profile\/history$/);
	const rows = page
		.getByRole("table", { name: "Practice history" })
		.locator("tbody tr");
	await expect(rows).toHaveCount(3);
	await expect(page.getByText("1–3 of 3")).toBeVisible();

	await page.getByRole("button", { name: "WPM" }).click();
	await expect(rows.first()).toContainText("77");
	await page.getByRole("button", { name: "WPM" }).click();
	await expect(rows.first()).toContainText("42");

	// Filters live in the left rail as chips, like the rest of the site.
	const filters = page.getByRole("region", { name: "Filters" });
	const practice = filters.getByRole("group", { name: "Practice" });
	await practice.getByRole("button", { name: "Drill", exact: true }).click();
	await expect(page.getByText("No results match these filters.")).toBeVisible();
	await practice.getByRole("button", { name: "All", exact: true }).click();
	await expect(rows).toHaveCount(3);

	// Date presets and a custom calendar range.
	const date = filters.getByRole("group", { name: "Date" });
	await date.getByRole("button", { name: "7 days" }).click();
	await expect(rows).toHaveCount(3);
	await date.getByRole("button", { name: /Custom/ }).click();
	const calendar = page.getByRole("dialog");
	await calendar
		.getByRole("gridcell", { name: "1", exact: true })
		.first()
		.click();
	await calendar
		.getByRole("gridcell", { name: "2", exact: true })
		.first()
		.click();
	await expect(page.getByText("No results match these filters.")).toBeVisible();
	await expect(date.getByRole("button", { name: /– / })).toBeVisible();
	await filters.getByRole("button", { name: "Clear filters" }).click();
	await expect(rows).toHaveCount(3);

	await rows.first().click();
	await expect(page).toHaveURL(/\/profile\/history\/[0-9a-f-]{36}$/);
	const report = page.getByRole("region", { name: "Test results" });
	await expect(report.getByText(/Lap report · /)).toBeVisible();
	await expect(report.getByRole("button", { name: /Next lap/ })).toHaveCount(0);

	// History is private: the API refuses it for anyone else.
	const me = await (
		await page.request.get(`${HUDSON_URL}/user/me`, { headers })
	).json();
	const pub = await page.request.get(
		`${HUDSON_URL}/dashboard/user/${me.data.username}/history`,
	);
	expect(pub.status()).toBe(404);
});

test("the landing page shows your avatar when signed in", async ({ page }) => {
	await signUp(page, "Landing Avatar");
	// Stay on the home page rather than be sent to today's daily.
	await page.addInitScript(() =>
		sessionStorage.setItem("keys:daily-nudged", "1"),
	);
	await page.goto("/");
	await page.getByRole("button", { name: "Account menu" }).click();
	await expect(page.getByRole("menuitem", { name: /Profile/ })).toBeVisible();
	await expect(page.getByRole("link", { name: "Your profile" })).toHaveCount(0);
});

import { expect, type Page, test } from "@playwright/test";
import { BASE_URL, hudsonRunning, originHeaders, requireMailpit } from "./env";
import { latestLink } from "./mail";

// Requires the dev stack: tmcqueen + hudson + Mailpit (see compose.yml).

/** Navigate and wait for hydration so filled inputs aren't reset. */
async function open(page: Page, path: string) {
	await page.goto(path);
	await page.waitForLoadState("networkidle");
}

async function signOut(page: Page) {
	await page.getByRole("button", { name: "Account menu" }).click();
	await page.getByRole("menuitem", { name: "Sign out" }).click();
	await expect(page).toHaveURL(`${BASE_URL}/`);
	await page.goto("/typing/practice");
	await expect(
		page.getByRole("banner").getByRole("link", { name: "Sign In" }),
	).toBeVisible();
}

requireMailpit();

test("sign up, verify email, sign out, and return to a protected page", async ({
	page,
}) => {
	const email = `e2e-${Date.now()}@example.test`;
	const password = "password123";

	await open(page, "/signup");
	await page.getByLabel("Name").fill("E2E Racer");
	await page.getByLabel("Email").fill(email);
	await page.getByLabel("Password").fill(password);
	await page.getByRole("button", { name: "Sign up" }).click();

	// Password hashing + first compile can be slow when specs run in parallel.
	await expect(page).toHaveURL(/\/typing\/practice/, { timeout: 25_000 });
	// A new account is asked for its baseline test first, and the account
	// menu marks the email as unverified until the link is opened. Both wait
	// for the account's data from hudson, so only with hudson running.
	if (await hudsonRunning()) {
		await expect(page.getByText("Take your baseline.")).toBeVisible();
		await expect(
			page.getByRole("button", { name: "Account menu (email not verified)" }),
		).toBeVisible();
	}

	await page.goto(await latestLink(email, /Confirm your email/));
	await expect(
		page.getByRole("button", { name: "Account menu", exact: true }),
	).toBeVisible();

	await signOut(page);

	await page.goto("/profile");
	await expect(page).toHaveURL(/\/login\?callbackURL=%2Fprofile/);
	await page.getByLabel("Email").fill(email);
	await page.getByLabel("Password").fill(password);
	await page.getByRole("button", { name: "Login", exact: true }).click();
	await expect(page).toHaveURL(/\/profile$/);
});

test("reset a forgotten password", async ({ page, request }) => {
	const email = `e2e-reset-${Date.now()}@example.test`;
	await request.post("/api/auth/sign-up/email", {
		data: { email, password: "password123", name: "Reset Racer" },
		headers: originHeaders,
	});

	await open(page, "/login");
	await page.getByLabel("Email").fill(email);
	await page.getByRole("button", { name: "Forgot your password?" }).click();
	// Filtered: in dev, Next's "Compiling..." badge is a status too.
	await expect(
		page.getByRole("status").filter({ hasText: "reset link" }),
	).toBeVisible();

	await open(page, await latestLink(email, /Reset/));
	await page.getByLabel("New password").fill("brandnew789");
	await page.getByRole("button", { name: "Update password" }).click();
	await expect(
		page.getByRole("status").filter({ hasText: "updated" }),
	).toBeVisible();

	await open(page, "/login");
	await page.getByLabel("Email").fill(email);
	await page.getByLabel("Password").fill("brandnew789");
	await page.getByRole("button", { name: "Login", exact: true }).click();
	await expect(page).toHaveURL(/\/typing\/practice/);
});

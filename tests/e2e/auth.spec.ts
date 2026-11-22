import { expect, type Page, test } from "@playwright/test";
import { BASE_URL, MAILPIT_URL, originHeaders, requireMailpit } from "./env";

// Requires the dev stack: tmcqueen + hudson + Mailpit (see compose.yml).

async function latestLink(to: string, subject: RegExp): Promise<string> {
	for (let attempt = 0; attempt < 20; attempt++) {
		const res = await fetch(`${MAILPIT_URL}/api/v1/search?query=to:${to}`);
		const { messages } = (await res.json()) as {
			messages: { ID: string; Subject: string }[];
		};
		const message = messages.find((m) => subject.test(m.Subject));
		if (message) {
			const detail = await fetch(`${MAILPIT_URL}/api/v1/message/${message.ID}`);
			const { Text } = (await detail.json()) as { Text: string };
			const link = Text.match(/https?:\/\/\S+/)?.[0];
			if (link) return link;
		}
		await new Promise((resolve) => setTimeout(resolve, 500));
	}
	throw new Error(`No "${subject}" email for ${to}`);
}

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
	await expect(
		page.getByText("Please verify your email address"),
	).toBeVisible();
	await expect(
		page.getByRole("button", { name: "Account menu" }),
	).toBeVisible();

	await page.goto(await latestLink(email, /Verify/));
	await expect(page.getByText("Please verify your email address")).toBeHidden();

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
	await expect(page.getByRole("status")).toContainText("reset link");

	await open(page, await latestLink(email, /Reset/));
	await page.getByLabel("New password").fill("brandnew789");
	await page.getByRole("button", { name: "Update password" }).click();
	await expect(page.getByRole("status")).toContainText("updated");

	await open(page, "/login");
	await page.getByLabel("Email").fill(email);
	await page.getByLabel("Password").fill("brandnew789");
	await page.getByRole("button", { name: "Login", exact: true }).click();
	await expect(page).toHaveURL(/\/typing\/practice/);
});

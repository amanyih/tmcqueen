import { expect, type Page, test } from "@playwright/test";

// Requires the dev stack: tmcqueen + hudson + Mailpit (see compose.yml).
const MAILPIT = process.env.MAILPIT_URL ?? "http://localhost:8025";

async function latestLink(to: string, subject: RegExp): Promise<string> {
	for (let attempt = 0; attempt < 20; attempt++) {
		const res = await fetch(`${MAILPIT}/api/v1/search?query=to:${to}`);
		const { messages } = (await res.json()) as {
			messages: { ID: string; Subject: string }[];
		};
		const message = messages.find((m) => subject.test(m.Subject));
		if (message) {
			const detail = await fetch(`${MAILPIT}/api/v1/message/${message.ID}`);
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
	await expect(page).toHaveURL(/localhost:3000\/$/);
	await page.goto("/typing/practice");
	await expect(page.getByRole("link", { name: "Sign In" })).toBeVisible();
}

test.beforeAll(async () => {
	const ok = await fetch(`${MAILPIT}/api/v1/info`).then(
		(r) => r.ok,
		() => false,
	);
	test.skip(!ok, "Mailpit is not running");
});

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

	await expect(page).toHaveURL(/\/typing\/practice/);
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
		headers: { Origin: "http://localhost:3000" },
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

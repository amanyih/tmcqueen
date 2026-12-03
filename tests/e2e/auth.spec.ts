import type { Page } from "@playwright/test";
import { ADA } from "../fixtures/people";
import { Shell } from "../pages/shell";
import { authError } from "../support/auth";
import { expect, test } from "../support/test";

const PASSWORD = "correct-horse-battery";

/** The form's own message (Next.js also has an empty route announcer alert). */
const formAlert = (page: Page) => page.locator("form p[role=alert]");
const formStatus = (page: Page) => page.locator("form p[role=status]");

const loginForm = (page: Page) => ({
	email: page.getByLabel("Email"),
	password: page.getByLabel("Password", { exact: true }),
	submit: page.getByRole("button", { name: "Login" }),
	forgot: page.getByRole("button", { name: "Forgot your password?" }),
	alert: formAlert(page),
	status: formStatus(page),
});

test.describe("sign in", () => {
	test.beforeEach(({ auth }) => {
		auth.passwords.set(ADA.email, { password: PASSWORD, kind: "member" });
	});

	test("signs in and returns to the page that asked", async ({
		page,
		auth,
	}) => {
		await page.goto("/login?callbackURL=/leaderboard");
		await expect(
			page.getByRole("heading", { name: "Welcome back" }),
		).toBeVisible();
		const form = loginForm(page);
		await form.email.fill(ADA.email);
		await form.password.fill(PASSWORD);
		await form.submit.click();
		await expect(page).toHaveURL("/leaderboard");
		await expect(new Shell(page).accountMenu).toBeVisible();
		expect(auth.calls("sign-in/email")[0].body).toEqual({
			email: ADA.email,
			password: PASSWORD,
		});
	});

	test("without a destination, goes to practice", async ({ page }) => {
		await page.goto("/login");
		const form = loginForm(page);
		await form.email.fill(ADA.email);
		await form.password.fill(PASSWORD);
		await form.submit.click();
		await expect(page).toHaveURL("/typing/practice");
	});

	test("never follows a destination off the site", async ({ page }) => {
		await page.goto("/login?callbackURL=https://evil.example/steal");
		const form = loginForm(page);
		await form.email.fill(ADA.email);
		await form.password.fill(PASSWORD);
		await form.submit.click();
		await expect(page).toHaveURL("/typing/practice");
	});

	test("a wrong password is explained and can be retried", async ({ page }) => {
		await page.goto("/login");
		const form = loginForm(page);
		await form.email.fill(ADA.email);
		await form.password.fill("wrong-password");
		await form.submit.click();
		await expect(form.alert).toHaveText("Invalid email or password");
		await expect(form.submit).toBeEnabled();
		await expect(page).toHaveURL("/login");

		await form.password.fill(PASSWORD);
		await form.submit.click();
		await expect(page).toHaveURL("/typing/practice");
	});

	test("the sign-up tab keeps the destination", async ({ page }) => {
		await page.goto("/login?callbackURL=/daily");
		await expect(
			page.getByRole("link", { name: "Create account" }),
		).toHaveAttribute("href", "/signup?callbackURL=%2Fdaily");
		await expect(
			page.getByRole("link", { name: "Skip for now — practice as a guest" }),
		).toHaveAttribute("href", "/typing/practice");
	});

	test.describe("forgotten password", () => {
		test("needs the email first", async ({ page, auth }) => {
			await page.goto("/login");
			const form = loginForm(page);
			await form.forgot.click();
			await expect(form.alert).toHaveText("Enter your email above first.");
			expect(auth.calls("request-password-reset")).toHaveLength(0);
		});

		test("sends a reset link without saying whether the account exists", async ({
			page,
			auth,
		}) => {
			await page.goto("/login");
			const form = loginForm(page);
			await form.email.fill("someone@example.test");
			await form.forgot.click();
			await expect(form.status).toHaveText(
				"If that account exists, a reset link is on its way.",
			);
			expect(auth.calls("request-password-reset")[0].body).toEqual({
				email: "someone@example.test",
				redirectTo: "/reset-password",
			});
		});

		test("a failure to send is reported", async ({ page, auth }) => {
			auth.on("request-password-reset", authError(500, "Mail is down"));
			await page.goto("/login");
			const form = loginForm(page);
			await form.email.fill(ADA.email);
			await form.forgot.click();
			await expect(form.alert).toHaveText("Password reset could not be sent.");
		});
	});

	test.describe("with two-factor on", () => {
		test.beforeEach(({ auth }) => {
			auth.passwords.set(ADA.email, {
				password: PASSWORD,
				kind: "member",
				twoFactor: true,
			});
			const verify = async (code: unknown, valid: string) => {
				if (code !== valid) return authError(401, "Invalid code");
				await auth.signIn("member");
				return { body: { token: auth.session?.session.token } };
			};
			auth.on("two-factor/verify-totp", ({ body }) =>
				verify(body?.code, "123456"),
			);
			auth.on("two-factor/verify-backup-code", ({ body }) =>
				verify(body?.code, "abcde-12345"),
			);
		});

		async function toCodeStep(page: Page) {
			await page.goto("/login?callbackURL=/profile");
			const form = loginForm(page);
			await form.email.fill(ADA.email);
			await form.password.fill(PASSWORD);
			await form.submit.click();
			const code = page.getByLabel("Authentication code");
			await expect(code).toBeFocused();
			return code;
		}

		test("asks for a code after the password, then signs in", async ({
			page,
			auth,
		}) => {
			const code = await toCodeStep(page);
			expect(auth.session).toBeNull();
			await code.fill("123 456");
			await page.getByLabel("Trust this device for 30 days").check();
			await page.getByRole("button", { name: "Verify" }).click();
			await expect(page).toHaveURL("/profile");
			expect(auth.calls("two-factor/verify-totp")[0].body).toEqual({
				code: "123456",
				trustDevice: true,
			});
		});

		test("a wrong code is explained", async ({ page }) => {
			const code = await toCodeStep(page);
			await code.fill("000000");
			await page.getByRole("button", { name: "Verify" }).click();
			await expect(formAlert(page)).toHaveText(
				"That code didn't work. Check the time on your phone and try the newest code.",
			);
			await expect(page).toHaveURL(/\/login/);
		});

		test("a backup code works instead", async ({ page, auth }) => {
			await toCodeStep(page);
			await page.getByRole("button", { name: "Use a backup code" }).click();
			const backup = page.getByLabel("Backup code");
			await backup.fill(" abcde-00000 ");
			await page.getByRole("button", { name: "Verify" }).click();
			await expect(formAlert(page)).toHaveText(
				"That backup code didn't work. Each one works once.",
			);
			await backup.fill(" abcde-12345 ");
			await page.getByRole("button", { name: "Verify" }).click();
			await expect(page).toHaveURL("/profile");
			expect(auth.calls("two-factor/verify-backup-code").at(-1)?.body).toEqual({
				code: "abcde-12345",
				trustDevice: false,
			});
		});

		test("back returns to the password, cleared", async ({ page }) => {
			await toCodeStep(page);
			await page.getByRole("button", { name: "Back", exact: true }).click();
			const form = loginForm(page);
			await expect(form.email).toHaveValue(ADA.email);
			await expect(form.password).toHaveValue("");
		});
	});

	test("has no accessibility violations", async ({ page, a11y }) => {
		await page.goto("/login");
		await expect(loginForm(page).submit).toBeVisible();
		await a11y.check();
	});
});

test.describe("sign up", () => {
	const fill = async (page: Page, password = "long-enough-pw") => {
		await page.getByLabel("Name").fill("Ada Lovelace");
		await page.getByLabel("Email").fill(ADA.email);
		await page.getByLabel("Password").fill(password);
		await page.getByRole("button", { name: "Sign up" }).click();
	};

	test("creates the account and opens the welcome test", async ({
		page,
		auth,
	}) => {
		await page.goto("/signup");
		await fill(page);
		await expect(page.getByText("Welcome to Keys!")).toBeVisible();
		await expect(
			page.getByText(`We sent a verification link to ${ADA.email}.`),
		).toBeVisible();
		await expect(page).toHaveURL("/typing/practice?welcome=1");
		expect(auth.calls("sign-up/email")[0].body).toEqual({
			name: "Ada Lovelace",
			email: ADA.email,
			password: "long-enough-pw",
			callbackURL: "/typing/practice",
		});
	});

	test("goes back to the page that asked", async ({ page }) => {
		await page.goto("/signup?callbackURL=/daily");
		await fill(page);
		await expect(page).toHaveURL("/daily");
	});

	test("a short password is refused before sending", async ({ page, auth }) => {
		await page.goto("/signup");
		await fill(page, "short");
		const tooShort = await page
			.getByLabel("Password")
			.evaluate((el: HTMLInputElement) => el.validity.tooShort);
		expect(tooShort).toBe(true);
		await expect(page).toHaveURL("/signup");
		expect(auth.calls("sign-up/email")).toHaveLength(0);
	});

	test("a taken email is explained", async ({ page, auth }) => {
		auth.on(
			"sign-up/email",
			authError(422, "User already exists. Use another email."),
		);
		await page.goto("/signup");
		await fill(page);
		await expect(formAlert(page)).toHaveText(
			"User already exists. Use another email.",
		);
		await expect(page).toHaveURL("/signup");
	});

	test("links to the terms, privacy policy and sign in", async ({ page }) => {
		await page.goto("/signup?callbackURL=/leaderboard");
		await expect(page.getByRole("link", { name: "terms" })).toHaveAttribute(
			"href",
			"/terms",
		);
		await expect(
			page.getByRole("link", { name: /privacy/i }).last(),
		).toHaveAttribute("href", "/privacy");
		await expect(page.getByRole("link", { name: "Sign in" })).toHaveAttribute(
			"href",
			"/login?callbackURL=%2Fleaderboard",
		);
	});

	test("has no accessibility violations", async ({ page, a11y }) => {
		await page.goto("/signup");
		await expect(page.getByRole("button", { name: "Sign up" })).toBeVisible();
		await a11y.check();
	});
});

test.describe("reset password", () => {
	const field = (page: Page) => page.getByLabel("New password");
	const submit = (page: Page) =>
		page.getByRole("button", { name: "Update password" });

	test("sets the new password from the emailed link", async ({
		page,
		auth,
	}) => {
		await page.goto("/reset-password?token=reset-token-123");
		await field(page).fill("brand-new-password");
		await submit(page).click();
		await expect(formStatus(page)).toHaveText(
			"Your password has been updated. You can log in now.",
		);
		expect(auth.calls("reset-password")[0].body).toEqual({
			token: "reset-token-123",
			newPassword: "brand-new-password",
		});
		await expect(submit(page)).toBeDisabled();
		await expect(
			page.getByRole("link", { name: "Back to login" }),
		).toHaveAttribute("href", "/login");
	});

	test("an expired token is explained", async ({ page, auth }) => {
		auth.on("reset-password", authError(400, "Invalid token"));
		await page.goto("/reset-password?token=old-token");
		await field(page).fill("brand-new-password");
		await submit(page).click();
		await expect(formAlert(page)).toHaveText(
			"This reset link is invalid or expired.",
		);
		await expect(submit(page)).toBeEnabled();
	});

	for (const url of [
		"/reset-password",
		"/reset-password?error=INVALID_TOKEN&token=x",
	]) {
		test(`a broken link can't be used (${url})`, async ({ page, auth }) => {
			await page.goto(url);
			await expect(formAlert(page)).toHaveText(
				"This reset link is invalid or expired.",
			);
			if (!url.includes("token")) {
				await expect(field(page)).toBeDisabled();
				await expect(submit(page)).toBeDisabled();
			}
			expect(auth.calls("reset-password")).toHaveLength(0);
		});
	}
});

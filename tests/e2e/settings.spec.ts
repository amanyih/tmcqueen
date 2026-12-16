import { readFile } from "node:fs/promises";
import type { Page } from "@playwright/test";
import { ADA } from "../fixtures/people";
import { PracticePage } from "../pages/practice";
import { Shell } from "../pages/shell";
import { authError } from "../support/auth";
import { fail } from "../support/hudson";
import { expect, hydrated, test } from "../support/test";

const section = (page: Page, name: string) =>
	page.getByRole("region", { name, exact: true });

const TOTP_URI =
	"otpauth://totp/Keys:ada%40example.test?secret=JBSWY3DPEHPK3PXPJBSW&issuer=Keys";
const BACKUP_CODES = ["aaaa-1111", "bbbb-2222", "cccc-3333", "dddd-4444"];

test.describe("settings", () => {
	test.use({ account: "member" });

	test.describe("account", () => {
		test("shows who you are and links to your profile", async ({ page }) => {
			await page.goto("/settings");
			const account = section(page, "Account");
			await expect(account).toContainText(`@${ADA.username}`);
			await expect(account).toContainText(ADA.email);
			await expect(
				account.getByRole("link", { name: "Edit profile" }),
			).toHaveAttribute("href", "/profile");
		});

		test("changing your password signs out other devices", async ({
			page,
			auth,
		}) => {
			auth.on("change-password", { body: { token: null } });
			await page.goto("/settings");
			const account = section(page, "Account");
			const toggle = account.getByRole("button", { name: "Change password" });
			await toggle.click();
			await expect(toggle).toHaveAttribute("aria-expanded", "true");
			await account.getByLabel("Current password").fill("old-password");
			await account.getByLabel("New password").fill("new-password-123");
			await account.getByRole("button", { name: "Save" }).click();
			await expect(page.getByText("Password changed")).toBeVisible();
			await expect(
				page.getByText("Other devices were signed out."),
			).toBeVisible();
			expect(auth.calls("change-password")[0].body).toEqual({
				currentPassword: "old-password",
				newPassword: "new-password-123",
				revokeOtherSessions: true,
			});
			await expect(account.getByLabel("Current password")).toHaveCount(0);
		});

		test("a wrong current password is reported", async ({ page, auth }) => {
			auth.on("change-password", authError(400, "Invalid password"));
			await page.goto("/settings");
			const account = section(page, "Account");
			await account.getByRole("button", { name: "Change password" }).click();
			await account.getByLabel("Current password").fill("wrong-one");
			await account.getByLabel("New password").fill("new-password-123");
			await account.getByRole("button", { name: "Save" }).click();
			await expect(page.getByText("Password not changed")).toBeVisible();
			await expect(page.getByText("Invalid password")).toBeVisible();
			await expect(account.getByLabel("Current password")).toHaveValue(
				"wrong-one",
			);
		});

		test.describe("signed up with GitHub", () => {
			test.beforeEach(({ auth }) => {
				auth.on("list-accounts", {
					body: [
						{
							id: "acc-2",
							providerId: "github",
							accountId: "12345",
							userId: ADA.authId,
							createdAt: "2026-09-01T10:00:00.000Z",
							updatedAt: "2026-09-01T10:00:00.000Z",
							scopes: [],
						},
					],
				});
			});

			test("sets a password through an email link", async ({ page, auth }) => {
				await page.goto("/settings");
				const account = section(page, "Account");
				await account.getByRole("button", { name: "Set a password" }).click();
				await expect(
					page.getByText("Check your email for a link to set it"),
				).toBeVisible();
				expect(auth.calls("request-password-reset")[0].body).toEqual({
					email: ADA.email,
					redirectTo: "/reset-password",
				});
				await expect(
					account.getByRole("button", { name: "Change password" }),
				).toHaveCount(0);
			});

			test("two-factor waits for a password", async ({ page }) => {
				await page.goto("/settings");
				await expect(section(page, "Account")).toContainText(
					"Set a password first (above); two-factor protects password sign-in.",
				);
			});

			test("deleting needs only the confirmation word", async ({
				page,
				auth,
			}) => {
				auth.on("delete-user", { body: { success: true } });
				await page.goto("/settings");
				await page.getByRole("button", { name: "Delete account" }).click();
				const dialog = page.getByRole("alertdialog");
				await expect(dialog.getByLabel("Your password")).toHaveCount(0);
				await dialog.getByLabel('Type "delete" to confirm').fill("delete");
				await dialog.getByRole("button", { name: "Delete forever" }).click();
				await expect(page).toHaveURL("/");
				expect(auth.calls("delete-user")[0].body).toEqual({});
			});
		});
	});

	test.describe("two-factor", () => {
		test("turning it on: password, code, then backup codes", async ({
			page,
			auth,
		}) => {
			auth.on("two-factor/enable", ({ body }) =>
				body?.password === "correct-horse"
					? {
							body: {
								method: "totp",
								totpURI: TOTP_URI,
								backupCodes: BACKUP_CODES,
							},
						}
					: authError(400, "Invalid password"),
			);
			auth.on("two-factor/verify-totp", ({ body }) => {
				if (body?.code !== "123456") return authError(401, "Invalid code");
				if (auth.session) auth.session.user.twoFactorEnabled = true;
				return { body: { token: "t" } };
			});
			await page.goto("/settings");
			const account = section(page, "Account");
			await expect(account).toContainText(
				"Ask for a code from an authenticator app",
			);
			await account.getByRole("button", { name: "Turn on" }).click();
			const dialog = page.getByRole("dialog", {
				name: "Two-factor authentication",
			});
			const cont = dialog.getByRole("button", { name: "Continue" });
			await expect(cont).toBeDisabled();

			await dialog.getByLabel("Your password").fill("wrong");
			await cont.click();
			await expect(page.getByText("Couldn't start")).toBeVisible();

			await dialog.getByLabel("Your password").fill("correct-horse");
			await cont.click();
			await expect(
				dialog.getByRole("img", { name: "QR code for your authenticator app" }),
			).toBeVisible();
			await expect(dialog).toContainText("JBSW Y3DP EHPK 3PXP JBSW");

			const code = dialog.getByLabel("Code from your authenticator app");
			await expect(code).toBeFocused();
			await code.fill("000 000");
			await dialog.getByRole("button", { name: "Turn on" }).click();
			await expect(page.getByText("That code didn't work")).toBeVisible();

			await code.fill("123 456");
			await dialog.getByRole("button", { name: "Turn on" }).click();
			expect(auth.calls("two-factor/verify-totp").at(-1)?.body).toEqual({
				code: "123456",
			});
			// The codes stay up until you're done with them.
			await expect(dialog).toContainText("Save these backup codes now.");
			await expect(dialog.getByRole("listitem")).toHaveText(BACKUP_CODES);
			const download = page.waitForEvent("download");
			await dialog.getByRole("button", { name: "Download" }).click();
			const file = await download;
			expect(file.suggestedFilename()).toBe("keys-backup-codes.txt");
			expect(await readFile(await file.path(), "utf8")).toContain("cccc-3333");

			await dialog.getByRole("button", { name: "Done" }).click();
			await expect(dialog).toBeHidden();
			await expect(account).toContainText(
				"On. Signing in with your password also asks for a code",
			);
		});

		test.describe("when on", () => {
			// `hudson` signs the account in; then turn two-factor on.
			test.beforeEach(({ hudson: _, auth }) => {
				if (auth.session) auth.session.user.twoFactorEnabled = true;
			});

			test("new backup codes replace the old ones", async ({ page, auth }) => {
				auth.on("two-factor/generate-backup-codes", {
					body: { status: true, backupCodes: ["new1-0000", "new2-0000"] },
				});
				await page.goto("/settings");
				await section(page, "Account")
					.getByRole("button", { name: "New backup codes" })
					.click();
				const dialog = page.getByRole("dialog", { name: "New backup codes" });
				await dialog.getByLabel("Your password").fill("correct-horse");
				await dialog.getByRole("button", { name: "New backup codes" }).click();
				await expect(dialog.getByRole("listitem")).toHaveText([
					"new1-0000",
					"new2-0000",
				]);
				expect(auth.calls("two-factor/generate-backup-codes")[0].body).toEqual({
					password: "correct-horse",
				});
			});

			test("turning it off", async ({ page, auth }) => {
				auth.on("two-factor/disable", () => {
					if (auth.session) auth.session.user.twoFactorEnabled = false;
					return { body: { status: true } };
				});
				await page.goto("/settings");
				const account = section(page, "Account");
				await account.getByRole("button", { name: "Turn off" }).click();
				const dialog = page.getByRole("dialog", {
					name: "Turn off two-factor?",
				});
				await dialog.getByLabel("Your password").fill("correct-horse");
				await dialog.getByRole("button", { name: "Turn off" }).click();
				await expect(page.getByText("Two-factor is off")).toBeVisible();
				await expect(
					account.getByRole("button", { name: "Turn on" }),
				).toBeVisible();
			});

			test("a refused turn-off keeps it on", async ({ page, auth }) => {
				auth.on("two-factor/disable", authError(400, "Invalid password"));
				await page.goto("/settings");
				await section(page, "Account")
					.getByRole("button", { name: "Turn off" })
					.click();
				const dialog = page.getByRole("dialog", {
					name: "Turn off two-factor?",
				});
				await dialog.getByLabel("Your password").fill("nope");
				await dialog.getByRole("button", { name: "Turn off" }).click();
				await expect(page.getByText("Two-factor is still on")).toBeVisible();
				await expect(dialog).toBeVisible();
			});
		});
	});

	test.describe("notifications and privacy", () => {
		test("muting a kind of notification is saved on the account", async ({
			page,
			hudson,
		}) => {
			await page.goto("/settings");
			const friends = section(page, "Notifications").getByRole("switch", {
				name: "Friends",
			});
			await expect(friends).toBeChecked();
			await friends.click();
			await expect(friends).not.toBeChecked();
			expect(
				(await hudson.next("PATCH", "/user/me/preferences", { past: true }))
					.body,
			).toEqual({ mutedNotifications: ["friends"] });

			await page.reload();
			await expect(
				section(page, "Notifications").getByRole("switch", { name: "Friends" }),
			).not.toBeChecked();
		});

		test("streak reminders can be turned off, and emails link here", async ({
			page,
			hudson,
		}) => {
			await page.goto("/settings#notifications");
			const notifications = section(page, "Notifications");
			await expect(notifications).toHaveAttribute("id", "notifications");
			const reminders = notifications.getByRole("switch", {
				name: "Daily streak reminders",
			});
			await expect(reminders).toBeChecked();
			await reminders.click();
			expect(
				(await hudson.next("PATCH", "/user/me/preferences", { past: true }))
					.body,
			).toEqual({ mutedNotifications: ["reminders"] });
		});

		test("a failed save puts the switch back", async ({ page, hudson }) => {
			hudson.patch("/user/me/preferences", fail(500, "Try again later"));
			await page.goto("/settings");
			const ghost = page.getByRole("switch", { name: "Race as a ghost" });
			await expect(ghost).toBeChecked();
			await ghost.click();
			await expect(page.getByText("Could not save")).toBeVisible();
			await expect(page.getByText("Try again later")).toBeVisible();
			await expect(ghost).toBeChecked();
		});

		test("opting out of ghost races", async ({ page, hudson }) => {
			await page.goto("/settings");
			await page.getByRole("switch", { name: "Race as a ghost" }).click();
			expect(
				(await hudson.next("PATCH", "/user/me/preferences", { past: true }))
					.body,
			).toEqual({ allowGhost: false });
		});

		test("downloading your data", async ({ page, hudson }) => {
			hudson.get("/user/me/export", {
				results: [{ id: "r1", wpm: 92 }],
				races: [],
			});
			await page.goto("/settings");
			const download = page.waitForEvent("download");
			await page.getByRole("button", { name: "Download my data" }).click();
			const file = await download;
			expect(file.suggestedFilename()).toMatch(
				/^keys-data-\d{4}-\d{2}-\d{2}\.json$/,
			);
			const data = JSON.parse(await readFile(await file.path(), "utf8"));
			expect(data.account).toMatchObject({
				email: ADA.email,
				name: ADA.displayName,
				emailVerified: true,
				signInMethods: ["credential"],
			});
			expect(data.results).toEqual([{ id: "r1", wpm: 92 }]);
		});

		test("a failed export is reported", async ({ page, hudson }) => {
			hudson.get("/user/me/export", fail(503, "Export is busy"));
			await page.goto("/settings");
			await page.getByRole("button", { name: "Download my data" }).click();
			await expect(page.getByText("Could not export your data")).toBeVisible();
			await expect(page.getByText("Export is busy")).toBeVisible();
		});

		test("deleting the account needs your password and the word", async ({
			page,
			auth,
		}) => {
			auth.on("delete-user", { body: { success: true } });
			await page.goto("/settings");
			await page.getByRole("button", { name: "Delete account" }).click();
			const dialog = page.getByRole("alertdialog", {
				name: "Delete your account?",
			});
			const forever = dialog.getByRole("button", { name: "Delete forever" });
			await expect(forever).toBeDisabled();
			await dialog.getByLabel('Type "delete" to confirm').fill("DELETE");
			await expect(forever).toBeDisabled();
			await dialog.getByLabel("Your password").fill("correct-horse");
			await expect(forever).toBeEnabled();
			await forever.click();
			await expect(
				page.getByText("Your account and data were deleted"),
			).toBeVisible();
			await expect(page).toHaveURL("/");
			expect(auth.calls("delete-user")[0].body).toEqual({
				password: "correct-horse",
			});
		});

		test("keeping the account closes the dialog", async ({ page, auth }) => {
			await page.goto("/settings");
			await page.getByRole("button", { name: "Delete account" }).click();
			await page.getByRole("button", { name: "Keep my account" }).click();
			await expect(page.getByRole("alertdialog")).toBeHidden();
			expect(auth.calls("delete-user")).toHaveLength(0);
		});

		test("a refused delete is reported and nothing changes", async ({
			page,
			auth,
		}) => {
			auth.on("delete-user", authError(400, "Invalid password"));
			await page.goto("/settings");
			await page.getByRole("button", { name: "Delete account" }).click();
			const dialog = page.getByRole("alertdialog");
			await dialog.getByLabel("Your password").fill("wrong");
			await dialog.getByLabel('Type "delete" to confirm').fill("delete");
			await dialog.getByRole("button", { name: "Delete forever" }).click();
			await expect(page.getByText("Account not deleted")).toBeVisible();
			await expect(page).toHaveURL("/settings");
		});
	});

	test.describe("appearance", () => {
		test("a color scheme applies at once and stays after reload", async ({
			page,
		}) => {
			await page.goto("/settings");
			const graphite = section(page, "Appearance").getByRole("button", {
				name: /Graphite/,
			});
			await graphite.click();
			await expect(graphite).toHaveAttribute("aria-pressed", "true");
			await expect(page.locator("html")).toHaveAttribute(
				"data-theme",
				"graphite",
			);
			await page.reload();
			await expect(page.locator("html")).toHaveAttribute(
				"data-theme",
				"graphite",
			);
		});

		test("dark mode is applied and saved to the account", async ({
			page,
			hudson,
		}) => {
			await page.goto("/settings");
			await section(page, "Appearance")
				.getByRole("radio", { name: "Dark" })
				.click();
			await expect(page.locator("html")).toHaveClass(/\bdark\b/);
			expect(
				(await hudson.next("PATCH", "/configuration/me", { past: true })).body,
			).toEqual({ theme: "DARK" });
		});
	});

	test.describe("typing", () => {
		test("preferences are kept in this browser and can be reset", async ({
			page,
		}) => {
			const live = () =>
				section(page, "Typing").getByRole("switch", {
					name: "Live speed and accuracy",
				});
			const serif = () =>
				section(page, "Typing").getByRole("radio", { name: "Serif" });
			await page.goto("/settings");
			await hydrated(page);
			await expect(live()).toBeChecked();
			await live().click();
			await expect(live()).not.toBeChecked();
			await serif().click();
			await expect(serif()).toBeChecked();

			await page.reload();
			await expect(live()).not.toBeChecked();
			await expect(serif()).toBeChecked();

			await section(page, "Typing")
				.getByRole("button", { name: "Reset typing settings" })
				.click();
			await expect(live()).toBeChecked();
			await expect(serif()).not.toBeChecked();
		});

		test("the keyboard guide setting reaches the practice page", async ({
			page,
		}) => {
			const practice = new PracticePage(page);
			await practice.goto();
			await practice.ready();
			await expect(practice.guide).toBeVisible();

			await page.goto("/settings");
			await hydrated(page);
			const guide = section(page, "Keyboard").getByRole("switch", {
				name: "Keyboard guide",
			});
			await expect(guide).toBeChecked();
			await guide.click();
			await expect(guide).not.toBeChecked();

			await practice.goto();
			await practice.ready();
			await expect(practice.guide).toHaveCount(0);
		});
	});

	test.describe("practice defaults", () => {
		test("the default test is saved on the account", async ({
			page,
			hudson,
		}) => {
			await page.goto("/settings");
			const practice = section(page, "Practice");
			await practice.getByRole("radio", { name: "Words", exact: true }).click();
			await expect(page.getByText("Saved", { exact: true })).toBeVisible();
			expect(hudson.calls("PATCH", "/configuration/me")[0].body).toEqual({
				mode: "WORDS",
			});

			await practice
				.getByRole("radiogroup", { name: "Timed length" })
				.getByRole("radio", { name: "1 minute" })
				.click();
			await expect
				.poll(() => hudson.calls("PATCH", "/configuration/me").at(-1)?.body)
				.toEqual({ time: 60 });
		});

		test("a custom length is checked before saving", async ({
			page,
			hudson,
		}) => {
			await page.goto("/settings");
			const custom = section(page, "Practice").getByLabel(
				"Custom timed length",
			);
			await custom.fill("2");
			await custom.press("Enter");
			await expect(page.getByText("5–3600 seconds")).toBeVisible();
			await expect(custom).toHaveValue("");
			expect(hudson.calls("PATCH", "/configuration/me")).toHaveLength(0);

			await custom.fill("45");
			await custom.press("Enter");
			await expect
				.poll(() => hudson.calls("PATCH", "/configuration/me").at(-1)?.body)
				.toEqual({ time: 45 });
			await expect(section(page, "Practice")).toContainText("45 seconds");
		});

		test("a failed save is reported", async ({ page, hudson }) => {
			hudson.patch("/configuration/me", fail(500, "Config store down"));
			await page.goto("/settings");
			await section(page, "Practice")
				.getByRole("radio", { name: "Words", exact: true })
				.click();
			await expect(page.getByText("Could not save")).toBeVisible();
			await expect(page.getByText("Config store down")).toBeVisible();
		});
	});

	test.describe("help", () => {
		test("restarts the tour", async ({ page }) => {
			await page.goto("/settings");
			await page.getByRole("button", { name: "Start tour" }).click();
			await expect(
				page.getByRole("dialog", { name: "A quick tour of Keys" }),
			).toBeVisible();
		});

		test("opens the feedback form", async ({ page }) => {
			await page.goto("/settings");
			await page.getByRole("button", { name: "Send feedback" }).click();
			await expect(new Shell(page).feedbackDialog()).toBeVisible();
		});
	});

	test("has no accessibility violations", async ({ page, a11y }) => {
		await page.goto("/settings");
		await expect(
			section(page, "Notifications").getByRole("switch").first(),
		).toBeVisible();
		await a11y.check();
	});
});

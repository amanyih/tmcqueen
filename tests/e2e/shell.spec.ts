import { userMe } from "../fixtures/account";
import { dailyStreak } from "../fixtures/practice";
import { myRating, ratingBoard } from "../fixtures/social";
import { Shell } from "../pages/shell";
import { fail } from "../support/hudson";
import { expect, test } from "../support/test";

test.describe("navigation", () => {
	test("the main links lead to practice, races and the leaderboard", async ({
		page,
	}) => {
		const shell = new Shell(page);
		await page.goto("/about");
		for (const [name, path] of [
			["Practice", "/typing/practice"],
			["Race", "/typing/race"],
			["Leaderboard", "/leaderboard"],
		]) {
			await shell.mainNav.getByRole("link", { name }).click();
			await expect(page).toHaveURL(path);
			await expect(shell.mainNav.getByRole("link", { name })).toHaveAttribute(
				"aria-current",
				"page",
			);
		}
	});

	test("the current section stays marked on nested pages", async ({ page }) => {
		const shell = new Shell(page);
		await page.goto("/typing/race");
		await expect(
			shell.mainNav.getByRole("link", { name: "Race" }),
		).toHaveAttribute("aria-current", "page");
		await expect(
			shell.mainNav.getByRole("link", { name: "Practice" }),
		).not.toHaveAttribute("aria-current", "page");
	});

	test("the footer links to every public page", async ({ page }) => {
		const shell = new Shell(page);
		await page.goto("/leaderboard");
		const nav = shell.footer.getByRole("navigation", { name: "Footer" });
		for (const [name, href] of [
			["About", "/about"],
			["Leaderboard", "/leaderboard"],
			["Races", "/typing/race"],
			["Privacy", "/privacy"],
			["Terms", "/terms"],
		]) {
			await expect(nav.getByRole("link", { name })).toHaveAttribute(
				"href",
				href,
			);
		}
		await expect(shell.footer).toContainText(
			`© ${new Date().getFullYear()} Keys`,
		);
	});

	test("a skip link jumps past the navbar to the content", async ({ page }) => {
		await page.goto("/about");
		await page.keyboard.press("Tab");
		const skip = page.getByRole("link", { name: "Skip to content" });
		await expect(skip).toBeFocused();
		await skip.press("Enter");
		await expect(page.locator("#content")).toBeFocused();
	});

	test.describe("on a phone", () => {
		test.use({ viewport: { width: 390, height: 844 } });

		test("the menu opens, lists every section and closes on navigation", async ({
			page,
		}) => {
			const shell = new Shell(page);
			await page.goto("/about");
			await expect(shell.mainNav).toBeHidden();
			await shell.mobileMenu.click();
			const sheet = page.getByRole("dialog");
			for (const name of ["Practice", "Race", "Leaderboard", "About"]) {
				await expect(sheet.getByRole("link", { name })).toBeVisible();
			}
			await expect(sheet.getByRole("link", { name: "About" })).toHaveAttribute(
				"aria-current",
				"page",
			);
			await sheet.getByRole("link", { name: "Leaderboard" }).click();
			await expect(page).toHaveURL("/leaderboard");
			await expect(sheet).toBeHidden();
		});
	});

	test("unknown addresses get a helpful 404", async ({ page }) => {
		const response = await page.goto("/no-such-page");
		expect(response?.status()).toBe(404);
		await expect(
			page.getByRole("heading", { name: "There's nothing at this address" }),
		).toBeVisible();
		await page.getByRole("link", { name: "Take a typing test" }).click();
		await expect(page).toHaveURL("/typing/practice");
	});
});

test.describe("signed out", () => {
	test("sign in returns to the page you were on", async ({ page }) => {
		const shell = new Shell(page);
		await page.goto("/leaderboard");
		await expect(shell.signIn).toHaveAttribute(
			"href",
			"/login?callbackURL=%2Fleaderboard",
		);
		await expect(shell.accountMenu).toHaveCount(0);
		await expect(shell.notifications).toHaveCount(0);
	});

	for (const path of ["/profile", "/settings", "/growth", "/profile/history"]) {
		test(`${path} asks you to log in first`, async ({ page }) => {
			await page.goto(path);
			await expect(page).toHaveURL(
				`/login?callbackURL=${encodeURIComponent(path)}`,
			);
		});
	}

	test("the daily flame takes you to today's daily to play", async ({
		page,
	}) => {
		const shell = new Shell(page);
		await page.goto("/about");
		await expect(shell.dailyStreak).toHaveAccessibleName(
			"Daily challenge: play today's",
		);
		await expect(shell.dailyStreak).toHaveAttribute(
			"href",
			"/typing/practice?kind=daily",
		);
	});

	test("once today's daily is done here, the flame opens the board", async ({
		page,
	}) => {
		const today = new Date().toISOString().slice(0, 10);
		await page.addInitScript(
			(day) => localStorage.setItem("keys:daily-days", JSON.stringify([day])),
			today,
		);
		const shell = new Shell(page);
		await page.goto("/about");
		await expect(shell.dailyStreak).toHaveAccessibleName(
			"Daily challenge: 1-day streak, done for today",
		);
		await expect(shell.dailyStreak).toHaveAttribute("href", "/daily");
	});
});

test.describe("signed in", () => {
	test.use({ account: "member" });

	test("the account menu shows who you are and where to go", async ({
		page,
	}) => {
		const shell = new Shell(page);
		await page.goto("/about");
		await expect(shell.signIn).toHaveCount(0);
		const menu = await shell.openAccountMenu();
		await expect(menu).toContainText("Ada Lovelace");
		await expect(menu).toContainText("@ada_lovelace");
		await expect(
			menu.getByRole("menuitem", { name: "Profile" }),
		).toHaveAttribute("href", "/profile");
		await expect(
			menu.getByRole("menuitem", { name: "Settings" }),
		).toHaveAttribute("href", "/settings");
		await expect(
			menu.getByRole("menuitem", { name: /Verify your email/ }),
		).toHaveCount(0);
	});

	test("the account menu shows your race rating and rank", async ({ page }) => {
		const shell = new Shell(page);
		await page.goto("/about");
		const menu = await shell.openAccountMenu();
		const rating = menu.getByRole("menuitem", { name: /Race rating/ });
		await expect(rating).toContainText("1184");
		await expect(rating).toContainText("#4");
		await expect(rating).toHaveAttribute("href", "/leaderboard?board=races");
	});

	test("someone who never raced sees no rating in the menu", async ({
		page,
		hudson,
	}) => {
		hudson.get("/ratings", ratingBoard({ me: myRating({ races: 0 }) }));
		const shell = new Shell(page);
		await page.goto("/about");
		const menu = await shell.openAccountMenu();
		await expect(menu.getByRole("menuitem", { name: "Profile" })).toBeVisible();
		await expect(
			menu.getByRole("menuitem", { name: /Race rating/ }),
		).toHaveCount(0);
	});

	test("signing out ends the session and goes home", async ({ page, auth }) => {
		const shell = new Shell(page);
		await page.goto("/leaderboard");
		await shell.signOut();
		await expect(page).toHaveURL("/");
		expect(auth.calls("sign-out")).toHaveLength(1);
		await page.goto("/leaderboard");
		await expect(shell.signIn).toBeVisible();
		await page.goto("/profile");
		await expect(page).toHaveURL(/\/login\?callbackURL=%2Fprofile/);
	});

	test("a failed sign out says so and keeps you signed in", async ({
		page,
		auth,
	}) => {
		auth.on("sign-out", {
			status: 500,
			body: { message: "Database unavailable" },
		});
		const shell = new Shell(page);
		await page.goto("/leaderboard");
		await shell.signOut();
		await expect(shell.toast("Could not sign out")).toBeVisible();
		await expect(page).toHaveURL("/leaderboard");
		await expect(shell.accountMenu).toBeVisible();
	});

	test("the daily flame shows the streak and whether today is done", async ({
		page,
		hudson,
	}) => {
		const shell = new Shell(page);
		await page.goto("/about");
		await expect(shell.dailyStreak).toHaveAccessibleName(
			"Daily challenge: 6-day streak, play today to keep it",
		);
		await expect(shell.dailyStreak).toHaveText("6");
		await expect(shell.dailyStreak).toHaveAttribute(
			"href",
			"/typing/practice?kind=daily",
		);

		hudson.get(
			"/daily/streak/me",
			dailyStreak({ current: 7, playedToday: true }),
		);
		await page.reload();
		await expect(shell.dailyStreak).toHaveAccessibleName(
			"Daily challenge: 7-day streak, done for today",
		);
		await expect(shell.dailyStreak).toHaveAttribute("href", "/daily");
	});

	test("still knows you're signed in when hudson is down", async ({
		page,
		hudson,
	}) => {
		hudson.get("/user/me", fail(503, "Unavailable"));
		const shell = new Shell(page);
		await page.goto("/about");
		const menu = await shell.openAccountMenu();
		// Falls back to the session's name.
		await expect(menu).toContainText("Ada Lovelace");
	});

	test("the theme saved on the account is applied on sign in", async ({
		page,
		hudson,
	}) => {
		const me = userMe("member");
		hudson.get("/user/me", { ...me, Config: { ...me.Config, theme: "DARK" } });
		await page.goto("/about");
		await expect(page.locator("html")).toHaveClass(/\bdark\b/);
	});

	test("changing the theme is saved to the account", async ({
		page,
		hudson,
	}) => {
		const shell = new Shell(page);
		await page.goto("/about");
		await expect(shell.accountMenu).toBeVisible();
		const saved = hudson.next("PATCH", "/configuration/me");
		await shell.pickTheme("Dark");
		expect((await saved).body).toEqual({ theme: "DARK" });
		await expect(page.locator("html")).toHaveClass(/\bdark\b/);
	});
});

test.describe("unverified account", () => {
	test.use({ account: "unverified" });

	test("is asked to verify, with what it gets them", async ({ page, auth }) => {
		const shell = new Shell(page);
		await page.goto("/leaderboard");
		await expect(
			page.getByText(/Verify ada@example\.test to rank on leaderboards/),
		).toBeVisible();
		await expect(shell.accountMenu).toHaveAccessibleName(
			"Account menu (email not verified)",
		);

		await page.getByRole("button", { name: "Resend link" }).click();
		await expect(shell.toast("Verification link sent")).toBeVisible();
		expect(auth.calls("send-verification-email")[0].body).toMatchObject({
			email: "ada@example.test",
			callbackURL: "/leaderboard",
		});
	});

	test("can resend the link from the account menu", async ({ page, auth }) => {
		const shell = new Shell(page);
		await page.goto("/about");
		const menu = await shell.openAccountMenu();
		await menu.getByRole("menuitem", { name: /Verify your email/ }).click();
		await expect(shell.toast("Verification link sent")).toBeVisible();
		expect(auth.calls("send-verification-email")).toHaveLength(1);
	});

	test("hears when the link couldn't be sent", async ({ page, auth }) => {
		auth.on("send-verification-email", {
			status: 429,
			body: { message: "Too many requests" },
		});
		const shell = new Shell(page);
		await page.goto("/about");
		await page.getByRole("button", { name: "Resend link" }).click();
		await expect(shell.toast("Could not send the link")).toContainText(
			"Too many requests",
		);
	});
});

test.describe("new account", () => {
	test.use({ account: "newcomer" });

	test("is pointed at the baseline test first", async ({ page }) => {
		await page.goto("/leaderboard");
		await expect(page.getByText("Take your baseline.")).toBeVisible();
		await page.getByRole("link", { name: "Start" }).click();
		await expect(page).toHaveURL("/typing/practice?welcome=1");
		await expect(
			page.getByText("Your first 30-second test sets it: just start typing."),
		).toBeVisible();
	});
});

test.describe("walkthrough", () => {
	test.use({ account: "member" });

	test.beforeEach(({ hudson }) => {
		// Has a result, hasn't seen the tour.
		hudson.state.me.tourDoneAt = null;
	});

	test("offers a tour once there's a result, and 'No thanks' ends it for good", async ({
		page,
		hudson,
	}) => {
		await page.goto("/leaderboard");
		const tour = page.getByRole("dialog", { name: "A quick tour of Keys" });
		await expect(tour).toBeVisible();
		const saved = hudson.next("PATCH", "/user/me/preferences");
		await tour.getByRole("button", { name: "No thanks" }).click();
		expect((await saved).body).toEqual({ tourDone: true });
		await expect(tour).toBeHidden();
	});

	test("walks through the real pages, back and forth", async ({ page }) => {
		await page.goto("/leaderboard");
		await page.getByRole("button", { name: "Show me" }).click();
		await expect(page).toHaveURL(/\/typing\/practice/);
		await expect(
			page.getByRole("dialog", { name: "Ways to practice" }),
		).toBeVisible();
		await page.getByRole("button", { name: "Next", exact: true }).click();
		await expect(
			page.getByRole("dialog", { name: "Set up the test" }),
		).toBeVisible();
		await page.getByRole("button", { name: "Back" }).click();
		await expect(
			page.getByRole("dialog", { name: "Ways to practice" }),
		).toBeVisible();
	});

	test("escape skips it", async ({ page, hudson }) => {
		await page.goto("/leaderboard");
		await expect(
			page.getByRole("dialog", { name: "A quick tour of Keys" }),
		).toBeVisible();
		const saved = hudson.next("PATCH", "/user/me/preferences");
		await page.keyboard.press("Escape");
		expect((await saved).body).toEqual({ tourDone: true });
		await expect(page.getByRole("dialog")).toHaveCount(0);
	});
});

test.describe("feedback", () => {
	test("a visitor reports a bug with the page attached", async ({
		page,
		hudson,
	}) => {
		const shell = new Shell(page);
		await page.goto("/leaderboard");
		await shell.footer
			.getByRole("button", { name: "Report a bug or idea" })
			.click();
		const dialog = shell.feedbackDialog();
		await expect(dialog.getByRole("button", { name: "Bug" })).toHaveAttribute(
			"aria-pressed",
			"true",
		);
		await expect(dialog.getByText("Page: /leaderboard")).toBeVisible();
		const send = dialog.getByRole("button", { name: "Send" });
		await dialog.getByLabel("Your message").fill("abc");
		await expect(send).toBeDisabled();
		await dialog
			.getByLabel("Your message")
			.fill("The podium overlaps on small screens");
		await dialog
			.getByLabel("Your email (optional)")
			.fill("visitor@example.test");
		const sent = hudson.next("POST", "/feedback");
		await send.click();
		expect((await sent).body).toEqual({
			kind: "bug",
			message: "The podium overlaps on small screens",
			page: "/leaderboard",
			email: "visitor@example.test",
		});
		await expect(shell.toast("Thanks, we got it")).toContainText(
			"We'll look into it.",
		);
		await expect(dialog).toBeHidden();
	});

	test("an idea can be sent; a failure keeps what was written", async ({
		page,
		hudson,
	}) => {
		hudson.post("/feedback", fail(429, "Slow down"));
		const shell = new Shell(page);
		await page.goto("/about");
		await shell.footer
			.getByRole("button", { name: "Report a bug or idea" })
			.click();
		const dialog = shell.feedbackDialog();
		await dialog.getByRole("button", { name: "Idea" }).click();
		await expect(dialog.getByLabel("Your message")).toHaveAttribute(
			"placeholder",
			/What would you like Keys to do/,
		);
		await dialog.getByLabel("Your message").fill("A Dvorak leaderboard please");
		await dialog.getByRole("button", { name: "Send" }).click();
		await expect(shell.toast("Couldn't send it")).toContainText("Slow down");
		await expect(dialog.getByLabel("Your message")).toHaveValue(
			"A Dvorak leaderboard please",
		);
	});

	test.describe("signed in", () => {
		test.use({ account: "member" });

		test("isn't asked for an email and can open it from the account menu", async ({
			page,
			hudson,
		}) => {
			const shell = new Shell(page);
			await page.goto("/about");
			const menu = await shell.openAccountMenu();
			await menu
				.getByRole("menuitem", { name: "Report a bug or idea" })
				.click();
			const dialog = shell.feedbackDialog();
			await expect(dialog.getByLabel("Your email (optional)")).toHaveCount(0);
			await dialog.getByLabel("Your message").fill("Love the daily challenge");
			await dialog.getByRole("button", { name: "Other" }).click();
			const sent = hudson.next("POST", "/feedback");
			await dialog.getByRole("button", { name: "Send" }).click();
			expect((await sent).body).toEqual({
				kind: "other",
				message: "Love the daily challenge",
				page: "/about",
			});
			await expect(shell.toast("Thanks, we got it")).toContainText(
				"Every idea gets read.",
			);
		});
	});
});

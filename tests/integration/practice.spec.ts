// Full stack: results really saved to hudson and read back. The page's own
// behaviour is covered with mocks in tests/e2e/practice.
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

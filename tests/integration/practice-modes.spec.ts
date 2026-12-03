import { expect, type Page, test } from "@playwright/test";
import { HUDSON_URL, originHeaders, requireHudson } from "./env";

const input = (page: Page) => page.getByLabel("Typing practice input");
const results = (page: Page) =>
	page.getByRole("region", { name: "Test results" });

async function displayedText(page: Page) {
	const words = await page.locator("[data-word]").allTextContents();
	return words.join("").replace(/ /g, " ");
}

test.describe("practice modes with hudson", () => {
	requireHudson();

	test("drills are saved but don't set personal bests", async ({ page }) => {
		test.setTimeout(80_000);
		const email = `e2e-modes-${Date.now()}@example.test`;
		await page.request.post("/api/auth/sign-up/email", {
			data: { email, password: "password123", name: "Driller" },
			headers: originHeaders,
		});
		await page.goto("/typing/practice?kind=drill&drill=home");
		await expect(
			page.getByRole("button", { name: "Account menu" }),
		).toBeVisible();
		await expect(page.locator("[data-word]").first()).not.toBeEmpty();
		await input(page).focus();
		await page.keyboard.type(await displayedText(page), { delay: 40 });
		await expect(
			results(page).getByText("Saved to your profile."),
		).toBeVisible();
		// No personal-best chip for a drill.
		await expect(
			results(page).getByText(/personal best|First result/),
		).toHaveCount(0);

		const { token } = await (await page.request.get("/api/auth/token")).json();
		const headers = { Authorization: `Bearer ${token}` };
		const saved = await (
			await page.request.get(`${HUDSON_URL}/result/me`, { headers })
		).json();
		expect(saved.data[0]).toMatchObject({
			kind: "drill",
			mode: "WORDS",
			submode: 30,
		});
		const bests = await (
			await page.request.get(`${HUDSON_URL}/result/me/bests`, { headers })
		).json();
		expect(bests.data).toEqual([]);
		// Today's card (shown again once you leave the report) counts it.
		await page.keyboard.press("Escape");
		await expect(
			page.getByRole("region", { name: "Today" }).getByText(/1 test\b/),
		).toBeVisible();
	});
});

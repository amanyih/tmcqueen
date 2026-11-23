import { expect, test } from "@playwright/test";

test("public pages render", async ({ page }) => {
	await page.goto("/");
	await expect(page).toHaveTitle(/Typing McQueen/);

	await page.goto("/typing/practice");
	await expect(page.getByLabel("Typing practice input")).toBeAttached();

	await page.goto("/leaderboard");
	await expect(
		page.getByRole("heading", { name: "Leaderboard" }),
	).toBeVisible();
});

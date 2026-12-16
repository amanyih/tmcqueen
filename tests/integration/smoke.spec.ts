import { expect, test } from "@playwright/test";

test("public pages render", async ({ page }) => {
	// Stay on the home page rather than be sent to today's daily.
	await page.addInitScript(() =>
		sessionStorage.setItem("keys:daily-nudged", "1"),
	);
	await page.goto("/");
	await expect(page).toHaveTitle(/Keys/);

	await page.goto("/typing/practice");
	await expect(page.getByLabel("Typing practice input")).toBeAttached();

	await page.goto("/leaderboard");
	await expect(
		page.getByRole("heading", { name: "Leaderboard" }),
	).toBeVisible();
});

test("the landing page switches between light and dark", async ({ page }) => {
	// Stay on the home page rather than be sent to today's daily.
	await page.addInitScript(() =>
		sessionStorage.setItem("keys:daily-nudged", "1"),
	);
	await page.goto("/");
	const html = page.locator("html");
	const pick = async (name: string) => {
		await page.getByRole("button", { name: "Toggle theme" }).click();
		await page.getByRole("menuitem", { name }).click();
	};
	await pick("Light");
	await expect(html).not.toHaveClass(/\bdark\b/);
	await pick("Dark");
	await expect(html).toHaveClass(/\bdark\b/);
	// The choice sticks across visits.
	await page.reload();
	await expect(html).toHaveClass(/\bdark\b/);
	await pick("Light");
});

test("about explains what profiles show publicly", async ({ page }) => {
	await page.goto("/about");
	const data = page.getByRole("region", { name: "Your data" });
	await expect(data).toContainText("On your public profile");
	await expect(data).toContainText("Only for you");
	await expect(data).toContainText("per-key stats");
});

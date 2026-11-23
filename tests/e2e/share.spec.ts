import { expect, type Page, test } from "@playwright/test";
import { originHeaders, requireHudson } from "./env";

// Share cards and link previews (needs hudson for the race card).
requireHudson();

async function displayedText(page: Page) {
	const words = await page.locator("[data-word]").allTextContents();
	return words.join("").replace(/ /g, " ");
}

test("a test result shares as a card with a link to the same test", async ({
	page,
	context,
}) => {
	await context.grantPermissions(["clipboard-read", "clipboard-write"]);
	await page.goto("/typing/practice?mode=words&subMode=10");
	await expect(page.locator("[data-word]").first()).not.toBeEmpty();
	const text = await displayedText(page);
	await page.getByLabel("Typing practice input").focus();
	await page.keyboard.type(text, { delay: 5 });

	const report = page.getByRole("region", { name: "Test results" });
	await report.getByRole("button", { name: "Share" }).click();
	const dialog = page.getByRole("dialog", { name: "Share your result" });
	const card = dialog.getByRole("img", { name: "Your share card" });
	await expect(card).toBeVisible();
	await expect
		.poll(() => card.evaluate((img: HTMLImageElement) => img.naturalWidth))
		.toBe(1200);
	await dialog.getByRole("button", { name: "Copy link" }).click();
	const copied = await page.evaluate(() => navigator.clipboard.readText());
	const link = copied.match(/https?:\/\/\S+/)?.[0] ?? "";
	expect(link).toContain("/share/test?");

	// The shared page: the card, a challenge, and the same test one click away.
	await page.goto(link);
	await expect(
		page.getByRole("heading", { name: /Can you beat \d+ wpm\?/ }),
	).toBeVisible();
	await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
		"content",
		/\/api\/card\/test\?/,
	);
	await page.getByRole("link", { name: "Take the same test" }).click();
	await expect(page).toHaveURL(/mode=words&subMode=10/);
});

test("a race link previews as an invitation", async ({ page, request }) => {
	await page.goto("/typing/race");
	await page.getByRole("button", { name: "Create a race" }).first().click();
	await expect(page).toHaveURL(/\/typing\/race\/[0-9a-f-]{36}$/);
	const path = new URL(page.url()).pathname;
	await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
		"content",
		/^Join /,
	);
	await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
		"content",
		/\/api\/card\/race\//,
	);
	const image = await request.get(`/api/card/race/${path.split("/").pop()}`);
	// …and the lobby can share that invite card directly.
	await page.getByRole("button", { name: "Share invite" }).click();
	const invite = page.getByRole("dialog", { name: "Share the invite" });
	await expect(
		invite.getByRole("img", { name: "Your share card" }),
	).toBeVisible();
	await page.keyboard.press("Escape");
	expect(image.ok()).toBe(true);
	expect(image.headers()["content-type"]).toContain("image/png");
	// The lobby isn't over, so its link can be copied as an invite.
	await expect(
		page.getByRole("button", { name: "Copy link" }).first(),
	).toBeVisible();
	await expect(page.getByTestId("race-over")).toHaveCount(0);
});

test("growth numbers are for admins only", async ({ page }) => {
	const res = await page.request.post("/api/auth/sign-up/email", {
		data: {
			email: `e2e-growth-${crypto.randomUUID()}@example.test`,
			password: "password123",
			name: "Not Admin",
		},
		headers: originHeaders,
	});
	expect(res.ok()).toBe(true);
	await page.goto("/growth");
	await expect(page.getByText(/This page is for admins/)).toBeVisible();
});

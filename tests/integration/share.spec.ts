import { expect, type Page, test } from "@playwright/test";
import { originHeaders, requireHudson } from "./env";

// Share cards and link previews (needs hudson for the race card).
requireHudson();

async function displayedText(page: Page) {
	const words = await page.locator("[data-word]").allTextContents();
	return words.join("").replace(/ /g, " ");
}

test("a shared test links to the saved result, not editable numbers", async ({
	page,
	context,
	request,
}) => {
	await context.grantPermissions(["clipboard-read", "clipboard-write"]);
	await page.goto("/typing/practice?mode=words&subMode=10");
	await expect(page.locator("[data-word]").first()).not.toBeEmpty();
	const text = await displayedText(page);
	await page.getByLabel("Typing practice input").focus();
	// A believable speed: results over 350 wpm aren't saved.
	await page.keyboard.type(text, { delay: 60 });

	// A guest shares: the result is saved and gets its own link.
	const report = page.getByRole("region", { name: "Test results" });
	await report.getByRole("button", { name: "Share" }).click();
	const dialog = page.getByRole("dialog", { name: "Share your result" });
	await expect(dialog.getByTestId("share-link")).toHaveText(
		/\/result\/[0-9a-f-]{36}$/,
	);
	const card = dialog.getByRole("img", { name: "Your share card" });
	await expect
		.poll(() => card.evaluate((img: HTMLImageElement) => img.naturalWidth))
		.toBe(1200);
	await dialog.getByRole("button", { name: "Copy link" }).click();
	const copied = await page.evaluate(() => navigator.clipboard.readText());
	const link = copied.match(/https?:\/\/\S+/)?.[0] ?? "";
	expect(link).toMatch(/\/result\/[0-9a-f-]{36}$/);
	expect(link).not.toContain("?");

	// The link shows the real lap report, who typed it, and a challenge.
	await page.goto(link);
	await expect(
		page.getByRole("heading", { name: /typed \d+ wpm/ }),
	).toBeVisible();
	await expect(
		page.getByRole("region", { name: "Test results" }),
	).toBeVisible();
	await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
		"content",
		/\/api\/card\/result\/[0-9a-f-]{36}/,
	);
	const image = await request.get(
		`/api/card/result/${new URL(link).pathname.split("/").pop()}`,
	);
	expect(image.headers()["content-type"]).toContain("image/png");
	await page.getByRole("link", { name: /Take the same test/ }).click();
	await expect(page).toHaveURL(/mode=words&subMode=10/);

	// Results nobody shared aren't there.
	const missing = await request.get(`/result/${crypto.randomUUID()}`);
	expect(missing.status()).toBe(404);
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
	// …and the lobby's rail shares that invite card directly.
	await page.getByRole("button", { name: "Share invite" }).click();
	const invite = page.getByRole("dialog", { name: "Share the invite" });
	await expect(
		invite.getByRole("img", { name: "Your share card" }),
	).toBeVisible();
	await page.keyboard.press("Escape");
	expect(image.ok()).toBe(true);
	expect(image.headers()["content-type"]).toContain("image/png");
	// The lobby isn't over: the rail shares its invite (no bare Copy link).
	await expect(page.getByRole("button", { name: "Copy link" })).toHaveCount(0);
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

import { expect, test } from "../support/test";

test.describe("about", () => {
	test("explains Keys with live numbers and a table of contents", async ({
		page,
	}) => {
		await page.goto("/about");
		const now = page.getByRole("region", { name: "Right now" });
		const stat = (label: string) =>
			now.getByRole("term").filter({ hasText: label }).locator("..");
		await expect(stat("tests today")).toContainText("812");
		await expect(stat("words typed")).toContainText("3,052,600");
		await expect(stat("typists")).toContainText("1,425");

		const toc = page.getByRole("navigation", { name: "On this page" });
		await toc.getByRole("link", { name: "Races" }).click();
		await expect(page).toHaveURL(/#races$/);
		await expect(page.getByRole("heading", { name: "Races" })).toBeInViewport();
	});

	test("shows dashes when the numbers can't load", async ({ page, hudson }) => {
		hudson.get("/stats/public", { status: 503, body: {} } as never);
		await page.goto("/about");
		await expect(
			page
				.getByRole("region", { name: "Right now" })
				.getByRole("definition")
				.first(),
		).toHaveText("–");
	});

	test("has no accessibility violations", async ({ page, a11y }) => {
		await page.goto("/about");
		await expect(page.getByRole("region", { name: "Right now" })).toContainText(
			"812",
		);
		await a11y.check();
	});
});

for (const [path, title, other] of [
	["/privacy", "Privacy policy", "Terms of service"],
	["/terms", "Terms of service", "Privacy policy"],
] as const) {
	test.describe(title, () => {
		test("has a dated policy with contents that link to each section", async ({
			page,
		}) => {
			await page.goto(path);
			await expect(page).toHaveTitle(new RegExp(title));
			await expect(
				page.getByRole("heading", { level: 1, name: title }),
			).toBeVisible();
			await expect(
				page.getByText(/^Last updated \w+ \d+, \d{4}$/),
			).toBeVisible();
			// Every section id is unique on the page (the layout's skip link
			// targets #content), and the contents link to each one.
			const toc = page.getByRole("navigation", { name: "Contents" });
			const links = toc.locator('a[href^="#"]');
			const count = await links.count();
			expect(count).toBeGreaterThan(3);
			for (let i = 0; i < count; i++) {
				const href = await links.nth(i).getAttribute("href");
				await expect(page.locator(href as string)).toHaveCount(1);
			}
			await expect(
				toc.locator("..").getByRole("link", { name: other, exact: true }),
			).toHaveAttribute(
				"href",
				other === "Privacy policy" ? "/privacy" : "/terms",
			);
		});

		test("has no accessibility violations", async ({ page, a11y }) => {
			await page.goto(path);
			await a11y.check();
		});
	});
}

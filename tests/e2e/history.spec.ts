import type { Page } from "@playwright/test";
import { resultDetail } from "../fixtures/practice";
import { historyRows, page as pageOf, raceRows } from "../fixtures/profile";
import { stubShareCards } from "../support/cards";
import { fail } from "../support/hudson";
import { expect, test } from "../support/test";

const practice = (page: Page) =>
	page.getByRole("table", { name: "Practice history" });
const races = (page: Page) => page.getByRole("table", { name: "Race history" });
const filters = (page: Page) => page.getByRole("region", { name: "Filters" });

test.describe("history", () => {
	test("visitors are sent to sign in", async ({ page }) => {
		await page.goto("/profile/history");
		await expect(page).toHaveURL(/\/login\?callbackURL=%2Fprofile%2Fhistory/);
	});

	test.describe("practice", () => {
		test.use({ account: "member" });

		test("lists saved tests newest first", async ({ page, hudson }) => {
			await page.goto("/profile/history");
			await expect(
				page.getByRole("heading", { level: 1, name: "Your history" }),
			).toBeVisible();
			const rows = practice(page).locator("tbody tr");
			await expect(rows).toHaveCount(3);
			await expect(rows.nth(0)).toContainText("Typing test");
			await expect(rows.nth(0)).toContainText("30s · English");
			await expect(rows.nth(0)).toContainText("92");
			await expect(rows.nth(0)).toContainText("97.0%");
			await expect(rows.nth(1)).toContainText("Adaptive");
			await expect(rows.nth(1)).toContainText("25 words · English");
			await expect(
				page.getByRole("navigation", { name: "Pages" }),
			).toContainText("1–3 of 3");
			expect(
				Object.fromEntries(
					hudson.calls("GET", "/dashboard/me/history")[0].query,
				),
			).toEqual({ page: "0", limit: "25", sort: "date", order: "desc" });
		});

		test("a row opens its lap report", async ({ page, hudson }) => {
			hudson.get("/result/:id", resultDetail());
			await page.goto("/profile/history");
			const rows = practice(page).locator("tbody tr");
			await expect(rows).toHaveCount(3);
			await rows.nth(0).click();
			await expect(page).toHaveURL(
				"/profile/history/e0000000-0000-4000-8000-000000000001",
			);
		});

		test("flagged results are marked as not ranked", async ({
			page,
			hudson,
		}) => {
			hudson.get("/dashboard/me/history", () =>
				pageOf([{ ...historyRows(1)[0], flagged: true }]),
			);
			await page.goto("/profile/history");
			const rows = practice(page).locator("tbody tr");
			await expect(rows).toHaveCount(1);
			await expect(rows).toContainText("Not ranked");
		});

		test("sorting by a column flips its order on the second click", async ({
			page,
			hudson,
		}) => {
			await page.goto("/profile/history");
			await expect(practice(page).locator("tbody tr")).toHaveCount(3);
			const wpm = practice(page).getByRole("columnheader", { name: "WPM" });
			await expect(wpm).toHaveAttribute("aria-sort", "none");

			let next = hudson.next("GET", "/dashboard/me/history", {
				where: (r) =>
					r.query.get("sort") === "wpm" && r.query.get("order") === "desc",
			});
			await wpm.getByRole("button").click();
			await next;
			await expect(wpm).toHaveAttribute("aria-sort", "descending");

			next = hudson.next("GET", "/dashboard/me/history", {
				where: (r) =>
					r.query.get("sort") === "wpm" && r.query.get("order") === "asc",
			});
			await wpm.getByRole("button").click();
			await next;
			await expect(wpm).toHaveAttribute("aria-sort", "ascending");
			await expect(
				practice(page).getByRole("columnheader", { name: "Date" }),
			).toHaveAttribute("aria-sort", "none");
		});

		test("filters narrow the list and start again from page one", async ({
			page,
			hudson,
		}) => {
			hudson.get("/dashboard/me/history", ({ query }) =>
				pageOf(historyRows(), {
					total: 60,
					page: Number(query.get("page")),
				}),
			);
			await page.goto("/profile/history");
			const pager = page.getByRole("navigation", { name: "Pages" });
			await expect(pager).toContainText("1–25 of 60");
			await expect(
				pager.getByRole("button", { name: "Previous page" }),
			).toBeDisabled();

			let next = hudson.next("GET", "/dashboard/me/history", {
				where: (r) => r.query.get("page") === "1",
			});
			await pager.getByRole("button", { name: "Next page" }).click();
			await next;
			await expect(pager).toContainText("26–50 of 60");

			next = hudson.next("GET", "/dashboard/me/history", {
				where: (r) =>
					r.query.get("kind") === "daily" && r.query.get("page") === "0",
			});
			await filters(page)
				.getByRole("group", { name: "Practice" })
				.getByRole("button", { name: "Daily" })
				.click();
			await next;
			await expect(
				filters(page)
					.getByRole("group", { name: "Practice" })
					.getByRole("button", { name: "Daily" }),
			).toHaveAttribute("aria-pressed", "true");

			// Choosing a test type reveals its lengths.
			next = hudson.next("GET", "/dashboard/me/history", {
				where: (r) =>
					r.query.get("mode") === "WORDS" && r.query.get("submode") === "50",
			});
			await filters(page)
				.getByRole("group", { name: "Test" })
				.getByRole("button", { name: "Word count" })
				.click();
			await filters(page)
				.getByRole("group", { name: "Length (words)" })
				.getByRole("button", { name: "50", exact: true })
				.click();
			await next;

			// Clearing goes back to the unfiltered first page (already cached).
			await filters(page)
				.getByRole("button", { name: "Clear filters" })
				.click();
			await expect(
				filters(page)
					.getByRole("group", { name: "Practice" })
					.getByRole("button", { name: "All" }),
			).toHaveAttribute("aria-pressed", "true");
			await expect(pager).toContainText("1–25 of 60");
			await expect(
				filters(page).getByRole("group", { name: "Length (words)" }),
			).toHaveCount(0);
		});

		test("empty history points to a first test", async ({ page, hudson }) => {
			hudson.get("/dashboard/me/history", pageOf([]));
			await page.goto("/profile/history");
			await expect(practice(page)).toContainText("No results yet.");
			await expect(
				practice(page).getByRole("link", { name: "Take a typing test" }),
			).toHaveAttribute("href", "/typing/practice");
		});

		test("no match for the filters says so", async ({ page, hudson }) => {
			await page.goto("/profile/history");
			await expect(practice(page).locator("tbody tr")).toHaveCount(3);
			hudson.get("/dashboard/me/history", pageOf([]));
			await filters(page)
				.getByRole("group", { name: "Practice" })
				.getByRole("button", { name: "Lesson" })
				.click();
			await expect(practice(page)).toContainText(
				"No results match these filters.",
			);
		});
	});

	test.describe("races", () => {
		test.use({ account: "member" });

		test("?tab=races lists your races with place and score", async ({
			page,
		}) => {
			await page.goto("/profile/history?tab=races");
			await expect(page.getByRole("tab", { name: "Races" })).toHaveAttribute(
				"aria-selected",
				"true",
			);
			const rows = races(page).locator("tbody tr");
			await expect(rows).toHaveCount(2);
			await expect(rows.nth(0)).toContainText("Copper Grand Prix");
			await expect(rows.nth(0).getByLabel("Winner")).toBeVisible();
			await expect(rows.nth(0)).toContainText("1 of 3");
			await expect(rows.nth(0)).toContainText("104");
			await expect(rows.nth(0)).toContainText("98%");
			await expect(
				rows.nth(0).getByRole("link", { name: "Copper Grand Prix" }),
			).toHaveAttribute(
				"href",
				"/typing/race/aaaaaaaa-aaaa-4aaa-8aaa-000000000001",
			);
			await expect(rows.nth(1).getByLabel("Winner")).toHaveCount(0);
		});

		test("each race shows how it moved your rating", async ({
			page,
			hudson,
		}) => {
			const [won, lost] = raceRows(2);
			hudson.get("/dashboard/me/races", () =>
				pageOf([
					{ ...won, ratingChange: 18 },
					{ ...lost, ratingChange: -9 },
				]),
			);
			await page.goto("/profile/history?tab=races");
			const rows = races(page).locator("tbody tr");
			await expect(rows.nth(0)).toContainText("+18");
			await expect(rows.nth(1)).toContainText("−9");
		});

		test("a race you didn't finish says so", async ({ page, hudson }) => {
			hudson.get("/dashboard/me/races", () =>
				pageOf([{ ...raceRows(1)[0], completionTime: null, isWinner: false }]),
			);
			await page.goto("/profile/history?tab=races");
			await expect(races(page)).toContainText("Did not finish");
		});

		test("switching tabs updates the address", async ({ page }) => {
			await page.goto("/profile/history");
			await page.getByRole("tab", { name: "Races" }).click();
			await expect(page).toHaveURL("/profile/history?tab=races");
			await expect(races(page)).toBeVisible();
			await page.getByRole("tab", { name: "Practice" }).click();
			await expect(page).toHaveURL("/profile/history");
		});

		test("no races yet", async ({ page, hudson }) => {
			hudson.get("/dashboard/me/races", pageOf([]));
			await page.goto("/profile/history?tab=races");
			await expect(races(page)).toContainText("No races yet.");
		});
	});

	test.describe("one result", () => {
		test.use({ account: "member" });
		const id = "e0000000-0000-4000-8000-000000000001";

		test("shows its lap report", async ({ page, hudson }) => {
			hudson.get("/result/:id", resultDetail());
			await page.goto(`/profile/history/${id}`);
			const results = page.getByRole("region", { name: "Results" });
			await expect(results).toContainText("92");
			await expect(
				page.getByRole("link", { name: "← History" }),
			).toHaveAttribute("href", "/profile/history");
			expect(hudson.calls("GET", "/result/:id")[0].params.id).toBe(id);
		});

		test("sharing makes it public and offers the link", async ({
			page,
			hudson,
		}) => {
			hudson.get("/result/:id", resultDetail());
			const cards = await stubShareCards(page);
			await page.goto(`/profile/history/${id}`);
			await page.getByRole("button", { name: "Share" }).click();
			const dialog = page.getByRole("dialog", { name: "Share this result" });
			await expect(dialog.getByTestId("share-link")).toHaveText(
				new RegExp(`/result/${id}$`),
			);
			expect(hudson.calls("POST", `/result/${id}/share`)).toHaveLength(1);
			await expect(
				dialog.getByRole("img", { name: "Your share card" }),
			).toBeVisible();
			expect(cards.some((p) => p.includes(id))).toBe(true);
		});

		test("a missing result is explained", async ({ page, hudson }) => {
			hudson.get("/result/:id", fail(404, "Result not found"));
			await page.goto(`/profile/history/${id}`);
			await expect(
				page.getByText("This result could not be found."),
			).toBeVisible();
			await expect(page.getByRole("button", { name: "Share" })).toHaveCount(0);
		});
	});

	test.describe("accessibility", () => {
		test.use({ account: "member" });

		test("the list has no violations", async ({ page, a11y }) => {
			await page.goto("/profile/history");
			await expect(practice(page).locator("tbody tr")).toHaveCount(3);
			await a11y.check();
		});
	});
});

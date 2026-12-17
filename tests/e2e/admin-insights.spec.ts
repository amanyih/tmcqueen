import type { Page } from "@playwright/test";
import { Shell } from "../pages/shell";
import { fail } from "../support/hudson";
import { expect, test } from "../support/test";

const stat = (page: Page, label: string) =>
	page
		.getByRole("term")
		.filter({ hasText: new RegExp(`^${label}$`) })
		.locator("..");
const panel = (page: Page, name: string) => page.getByRole("region", { name });
const shot = async (page: Page, name: string) => {
	if (process.env.SHOTS)
		await page.screenshot({
			path: `${process.env.SHOTS}/${name}.png`,
			fullPage: true,
		});
};

test.describe("admin area", () => {
	test.describe("as a member", () => {
		test.use({ account: "member" });

		test("is turned away, and the menu has no Admin link", async ({ page }) => {
			await page.goto("/admin");
			await expect(page.getByText(/This area is for admins/)).toBeVisible();
			await expect(
				page.getByRole("navigation", { name: "Admin sections" }),
			).toHaveCount(0);
			await new Shell(page).accountMenu.click();
			await expect(page.getByRole("menuitem", { name: "Admin" })).toHaveCount(
				0,
			);
		});
	});

	test("visitors are asked to log in", async ({ page }) => {
		await page.goto("/admin/races");
		await expect(page).toHaveURL(
			`/login?callbackURL=${encodeURIComponent("/admin/races")}`,
		);
	});

	test.describe("as an admin", () => {
		test.use({ account: "admin" });

		test("the account menu links to it", async ({ page }) => {
			await page.goto("/settings");
			await new Shell(page).accountMenu.click();
			await page.getByRole("menuitem", { name: "Admin" }).click();
			await expect(page).toHaveURL("/admin");
		});

		test("sections on the left, and what is never shown", async ({ page }) => {
			await page.goto("/admin");
			const nav = page.getByRole("navigation", { name: "Admin sections" });
			await expect(nav.getByRole("link")).toHaveText([
				"Overview",
				"Retention",
				"Practice",
				"Races",
				"Growth",
				"System",
				"Feedback",
			]);
			await expect(nav.getByRole("link", { name: "Overview" })).toHaveAttribute(
				"aria-current",
				"page",
			);
			const never = page.getByRole("region", {
				name: "What this area never shows",
			});
			await expect(never).toContainText("Anyone's name, email or account");
			await expect(never).toContainText(
				"Groups under five people (shown as <5)",
			);
			await nav.getByRole("link", { name: "Races" }).click();
			await expect(page).toHaveURL("/admin/races");
			await expect(nav.getByRole("link", { name: "Races" })).toHaveAttribute(
				"aria-current",
				"page",
			);
		});

		test("overview: actives, stickiness, the week and daily charts", async ({
			page,
		}) => {
			await page.goto("/admin");
			await expect(page).toHaveTitle(/^Overview · Admin/);
			await expect(stat(page, "Active yesterday")).toContainText("212");
			await expect(stat(page, "Active yesterday")).toContainText(
				"198.4 a day on average",
			);
			await expect(stat(page, "Stickiness")).toContainText("22%");
			await expect(stat(page, "Tests")).toContainText("+8% on the week before");
			await expect(stat(page, "Races finished")).toContainText(
				"−3% on the week before",
			);
			await expect(stat(page, "Tests per active person")).toContainText("6.6");
			await expect(stat(page, "Confirmed email")).toContainText("82%");
			const chart = panel(page, "Active people per day");
			await expect(chart.getByTestId("day-bars").locator("> div")).toHaveCount(
				31,
			);
			// Same numbers for screen readers.
			await expect(
				chart
					.getByRole("table", { name: "Active people per day" })
					.locator("tbody tr"),
			).toHaveCount(31);
			await shot(page, "admin-overview");
		});

		test("retention: signup weeks, with small weeks hidden", async ({
			page,
		}) => {
			await page.goto("/admin/retention");
			const table = page.getByRole("table", {
				name: "Share of each signup week still active later",
			});
			const rows = table.locator("tbody tr");
			await expect(rows).toHaveCount(8);
			// Newest first.
			await expect(rows.first()).toContainText("14 Dec");
			await expect(rows.nth(1)).toContainText("30%");
			const small = rows.filter({ hasText: "16 Nov" });
			await expect(small.locator("td").first()).toHaveText("<5");
			await expect(small).not.toContainText("%");
			await expect(
				page.getByRole("list", { name: "Days active in the last 30" }),
			).toContainText("15+ days<5");
			await expect(stat(page, "Played the same day")).toContainText("41%");
			await expect(
				page.getByRole("list", { name: "Notification groups muted" }),
			).toContainText("Reminders23%");
			await shot(page, "admin-retention");
		});

		test("practice: totals, speed spread and mixes", async ({ page }) => {
			await page.goto("/admin/practice");
			await expect(stat(page, "Tests")).toContainText("17,820");
			await expect(stat(page, "Tests")).toContainText("by 880 people");
			await expect(stat(page, "Typical speed")).toContainText("58 wpm");
			await expect(stat(page, "Flagged")).toContainText("1.2%");
			await expect(
				page.getByRole("list", { name: "Tests by speed" }),
			).toContainText("40–60 wpm6,100");
			await expect(
				page.getByRole("list", { name: "Tests by kind" }),
			).toContainText("Smart practice17%");
			await expect(
				page.getByRole("list", { name: "Tests by length" }),
			).toContainText("30 seconds44%");
			await expect(
				page.getByRole("list", { name: "Flag reasons" }),
			).toContainText("too fast140");
			await shot(page, "admin-practice");
		});

		test("races: outcomes, rating spread and the Grand Prix", async ({
			page,
		}) => {
			await page.goto("/admin/races");
			await expect(stat(page, "Races opened")).toContainText(
				"63% quick races · 12 Grand Prix",
			);
			await expect(stat(page, "Racers per race")).toContainText("2.6");
			await expect(stat(page, "Rematched")).toContainText("58% needed ghosts");
			await expect(
				page.getByRole("list", { name: "Accounts by race rating" }),
			).toContainText("1600–1800<5");
			const gp = page.getByRole("table", { name: "Recent Grand Prix" });
			await expect(gp.locator("tbody tr").first()).toContainText(
				"16 DecRan1422",
			);
			await expect(gp.locator("tbody tr").nth(1)).toContainText(
				"Nobody came<5<5",
			);
			await shot(page, "admin-races");
		});

		test("system: server, storage, notifications and schedules", async ({
			page,
			hudson,
		}) => {
			hudson.get("/feedback", []);
			await page.goto("/admin/system");
			await expect(stat(page, "Up for")).toContainText("2d 7h");
			await expect(stat(page, "Up for")).toContainText("version sha-4a6c7ab");
			await expect(stat(page, "Database")).toContainText("700 MB");
			await expect(stat(page, "Email")).toContainText("On");
			await expect(
				page.getByRole("table", { name: "Biggest tables" }),
			).toContainText("Result512,000496 MB");
			await expect(
				page.getByRole("table", { name: "Notifications this week" }),
			).toContainText("Daily streak41052%");
			await expect(panel(page, "Schedules (UTC)")).toContainText(
				"Daily Grand Prix19:00",
			);
			await expect(panel(page, "Feedback")).toContainText(
				"3 new, 7 this week.",
			);
			await panel(page, "Feedback")
				.getByRole("link", { name: "Open the inbox" })
				.click();
			await expect(page).toHaveURL("/admin/feedback");
			await shot(page, "admin-system");
		});

		test("a section that fails to load says so", async ({ page, hudson }) => {
			hudson.get("/admin/practice", fail(500, "boom"));
			await page.goto("/admin/practice");
			await expect(page.getByText("Couldn't load the numbers.")).toBeVisible();
			// The rest of the area still works.
			await expect(
				page.getByRole("navigation", { name: "Admin sections" }),
			).toBeVisible();
		});
	});
});

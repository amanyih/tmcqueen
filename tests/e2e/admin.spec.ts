import { feedbackItems, growthWeeks } from "../fixtures/admin";
import { fail } from "../support/hudson";
import { expect, test } from "../support/test";

test.describe("feedback inbox", () => {
	test.describe("as an admin", () => {
		test.use({ account: "admin" });

		test.beforeEach(({ hudson }) => {
			hudson.get("/feedback", ({ query }) =>
				feedbackItems((query.get("status") ?? "new") as "new"),
			);
			hudson.patch("/feedback/:id", {});
		});

		test("lists new reports with who sent them and from where", async ({
			page,
			hudson,
		}) => {
			await page.goto("/admin/feedback");
			await expect(
				page.getByRole("heading", { level: 1, name: "Feedback" }),
			).toBeVisible();
			const items = page.getByRole("main").getByRole("listitem");
			await expect(items).toHaveCount(2);
			const bug = items.filter({ hasText: "countdown froze" });
			await expect(bug).toContainText("Bug");
			await expect(bug).toContainText("Linus Torvalds (@linus_t)");
			await expect(bug).toContainText("/typing/race/");
			await expect(bug).toContainText("Android 14");
			await expect(
				bug.getByRole("link", { name: "linus@example.test" }),
			).toHaveAttribute("href", "mailto:linus@example.test");
			const idea = items.filter({ hasText: "Dvorak" });
			await expect(idea).toContainText("Idea");
			await expect(idea).toContainText("Signed out");
			expect(hudson.calls("GET", "/feedback")[0].query.get("status")).toBe(
				"new",
			);
		});

		test("triaging: seen, done and reopen", async ({ page, hudson }) => {
			await page.goto("/admin/feedback");
			const bug = page
				.getByRole("main")
				.getByRole("listitem")
				.filter({ hasText: "countdown froze" });
			await bug.getByRole("button", { name: "Mark seen" }).click();
			await bug.getByRole("button", { name: "Done" }).click();
			await expect
				.poll(() => hudson.calls("PATCH", "/feedback/:id").map((r) => r.body))
				.toEqual([{ status: "seen" }, { status: "done" }]);

			const next = hudson.next("GET", "/feedback", {
				where: (r) => r.query.get("status") === "done",
			});
			await page.getByRole("radio", { name: "Done" }).click();
			await next;
			const done = page
				.getByRole("main")
				.getByRole("listitem")
				.filter({ hasText: "countdown froze" });
			await expect(done.getByRole("button", { name: "Mark seen" })).toHaveCount(
				0,
			);
			await done.getByRole("button", { name: "Reopen" }).click();
			await expect
				.poll(() => hudson.calls("PATCH", "/feedback/:id").at(-1)?.body)
				.toEqual({ status: "new" });
		});

		test("an empty inbox says so", async ({ page, hudson }) => {
			hudson.get("/feedback", []);
			await page.goto("/admin/feedback");
			await expect(page.getByText("Nothing here.")).toBeVisible();
		});
	});

	test.describe("as anyone else", () => {
		test.use({ account: "member" });

		test("is turned away", async ({ page, hudson }) => {
			hudson.get("/feedback", fail(403, "Admins only"));
			await page.goto("/admin/feedback");
			await expect(
				page.getByText("The feedback inbox is for admins."),
			).toBeVisible();
			await expect(
				page.getByRole("link", { name: "Back home" }),
			).toHaveAttribute("href", "/");
		});
	});
});

test.describe("growth", () => {
	test.describe("as an admin", () => {
		test.use({ account: "admin" });

		test("shows this week and the weekly table", async ({ page, hudson }) => {
			hudson.get("/growth/weekly", growthWeeks());
			await page.goto("/growth");
			const stat = (label: string) =>
				page.getByRole("term").filter({ hasText: label }).locator("..");
			await expect(stat("Races this week")).toContainText("52");
			await expect(stat("New racers from links")).toContainText("61");
			await expect(stat("Per race")).toContainText("1.17");
			await expect(stat("Shares")).toContainText("15");
			const rows = page
				.getByRole("table", { name: "Growth by week" })
				.locator("tbody tr");
			await expect(rows).toHaveCount(2);
			expect(hudson.calls("GET", "/growth/weekly")[0].query.get("weeks")).toBe(
				"12",
			);
		});

		test("other errors are told apart from 'not allowed'", async ({
			page,
			hudson,
		}) => {
			hudson.get("/growth/weekly", fail(500, "boom"));
			await page.goto("/growth");
			await expect(page.getByText("Couldn't load the numbers.")).toBeVisible();
		});
	});

	test.describe("as a member", () => {
		test.use({ account: "member" });

		test("is told it's for admins", async ({ page, hudson }) => {
			hudson.get("/growth/weekly", fail(403, "Forbidden"));
			await page.goto("/growth");
			await expect(
				page.getByText("This page is for admins (ADMIN_EMAILS on the server)."),
			).toBeVisible();
		});
	});
});

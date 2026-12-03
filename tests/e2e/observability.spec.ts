import { Shell } from "../pages/shell";
import { fail } from "../support/hudson";
import { expect, test } from "../support/test";

test.describe("request ids", () => {
	test("every call to hudson carries its own id", async ({ page, hudson }) => {
		await page.goto("/leaderboard");
		await hudson.next("GET", "/result/leaderboard", { past: true });
		await hudson.next("GET", "/result/leaderboard/summary", { past: true });
		const ids = hudson.requests.map((r) => r.headers["x-request-id"]);
		for (const id of ids) expect(id).toMatch(/^[0-9a-f-]{36}$/);
		expect(new Set(ids).size).toBe(ids.length);
	});

	test("a bug report carries the failed call's id", async ({
		page,
		hudson,
	}) => {
		hudson.get("/result/leaderboard", fail(500, "Internal server error"));
		const failed = hudson.next("GET", "/result/leaderboard");
		const shell = new Shell(page);
		await page.goto("/leaderboard");
		const requestId = (await failed).headers["x-request-id"];
		// Queries retry server errors twice before giving up.
		await expect
			.poll(() => hudson.calls("GET", "/result/leaderboard").length, {
				timeout: 15_000,
			})
			.toBe(3);
		const lastId = hudson.calls("GET", "/result/leaderboard")[2].headers[
			"x-request-id"
		];
		expect(lastId).not.toBe(requestId);

		await shell.footer
			.getByRole("button", { name: "Report a bug or idea" })
			.click();
		const dialog = shell.feedbackDialog();
		await expect(dialog).toContainText(`the error's reference, ${lastId}`);
		await dialog.getByLabel("Your message").fill("The leaderboard won't load");
		const sent = hudson.next("POST", "/feedback");
		await dialog.getByRole("button", { name: "Send" }).click();
		expect((await sent).body.message).toBe(
			`The leaderboard won't load\n\nError reference: ${lastId}`,
		);
	});

	test("an idea doesn't carry an error reference", async ({ page, hudson }) => {
		hudson.get("/result/leaderboard", fail(500, "Internal server error"));
		const shell = new Shell(page);
		await page.goto("/leaderboard");
		await expect
			.poll(() => hudson.calls("GET", "/result/leaderboard").length, {
				timeout: 15_000,
			})
			.toBe(3);
		await shell.footer
			.getByRole("button", { name: "Report a bug or idea" })
			.click();
		const dialog = shell.feedbackDialog();
		await dialog.getByRole("button", { name: "Idea" }).click();
		await expect(dialog).not.toContainText("reference");
		await dialog.getByLabel("Your message").fill("Dark mode for the podium");
		const sent = hudson.next("POST", "/feedback");
		await dialog.getByRole("button", { name: "Send" }).click();
		expect((await sent).body.message).toBe("Dark mode for the podium");
	});

	test("a bug report with no recent error has no reference", async ({
		page,
		hudson,
	}) => {
		const shell = new Shell(page);
		await page.goto("/leaderboard");
		await shell.footer
			.getByRole("button", { name: "Report a bug or idea" })
			.click();
		const dialog = shell.feedbackDialog();
		await expect(dialog).not.toContainText("reference");
		await dialog.getByLabel("Your message").fill("Fine, just saying hi");
		const sent = hudson.next("POST", "/feedback");
		await dialog.getByRole("button", { name: "Send" }).click();
		expect((await sent).body.message).toBe("Fine, just saying hi");
	});
});

test.describe("web vitals", () => {
	test("are sent to the site by route, never by URL", async ({
		page,
		hudson,
	}) => {
		hudson.get("/user/:handle", fail(404, "User not found"));
		hudson.get("/dashboard/user/:handle", fail(404, "User not found"));
		const vitals: Record<string, unknown>[] = [];
		await page.route("**/api/vitals", async (route) => {
			vitals.push(route.request().postDataJSON());
			await route.fulfill({ status: 204 });
		});
		await page.goto("/u/someone");
		// TTFB and FCP are reported as soon as they're known.
		await expect.poll(() => vitals.map((v) => v.name)).toContain("TTFB");
		for (const vital of vitals) {
			expect(vital).toEqual({
				name: expect.stringMatching(/^(LCP|INP|CLS|FCP|TTFB)$/),
				value: expect.any(Number),
				rating: expect.stringMatching(/^(good|needs-improvement|poor)$/),
				route: "/u/[handle]",
			});
		}
	});
});

test.describe("error reporting off (no DSN in this build)", () => {
	test("nothing is downloaded or sent for it", async ({
		page,
		hudson,
		pageErrors,
	}) => {
		hudson.get("/result/leaderboard", fail(500, "Internal server error"));
		const reports: string[] = [];
		page.on("request", (request) => {
			const url = request.url();
			if (/\/monitoring|sentry/i.test(url)) reports.push(url);
		});
		await page.goto("/leaderboard");
		await expect
			.poll(() => hudson.calls("GET", "/result/leaderboard").length, {
				timeout: 15_000,
			})
			.toBe(3);
		await page.evaluate(() =>
			setTimeout(() => {
				throw new Error("uncaught on purpose");
			}),
		);
		await expect.poll(() => pageErrors).toContain("uncaught on purpose");
		pageErrors.length = 0;
		expect(reports).toEqual([]);
	});
});

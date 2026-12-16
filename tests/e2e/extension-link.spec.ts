import type { Page } from "@playwright/test";
import { fail } from "./../support/hudson";
import { expect, test } from "./../support/test";

const TOKEN = `kx_${"t".repeat(43)}`;
const card = (page: Page) =>
	page.getByRole("region", { name: "Link the extension" });

/**
 * Stands in for the extension's content script: answers "keys:ping" and
 * "keys:link" the way it does (or not at all, with `answer: "silent"`).
 */
async function fakeExtension(
	page: Page,
	answer: { ok: boolean; displayName?: string; error?: string } | "silent",
) {
	await page.addInitScript((reply) => {
		addEventListener("message", (e) => {
			if (e.source !== window) return;
			if (e.data?.type === "keys:ping")
				postMessage({ type: "keys:here" }, location.origin);
			if (e.data?.type === "keys:link") {
				(window as unknown as { sentToken: string }).sentToken = e.data.token;
				if (reply !== "silent")
					postMessage({ type: "keys:linked", ...reply }, location.origin);
			}
		});
	}, answer);
}

test.describe("linking the browser extension", () => {
	test("visitors are asked to sign in first", async ({ page }) => {
		await page.goto("/extension/link");
		await expect(
			card(page).getByRole("link", { name: "Sign in" }),
		).toHaveAttribute("href", "/login?callbackURL=/extension/link");
	});

	test.describe("signed in", () => {
		test.use({ account: "member" });

		test("with the extension here, one click links it", async ({
			page,
			hudson,
		}) => {
			await fakeExtension(page, { ok: true, displayName: "Ada Lovelace" });
			hudson.post("/extension/links", { token: TOKEN });
			await page.goto("/extension/link");
			await expect(card(page)).toContainText(
				"The extension is installed in this browser.",
			);
			await card(page)
				.getByRole("button", { name: "Link this browser" })
				.click();
			await expect(page.getByTestId("link-done")).toContainText(
				"Linked to Ada Lovelace.",
			);
			expect(
				await page.evaluate(
					() => (window as unknown as { sentToken: string }).sentToken,
				),
			).toBe(TOKEN);
			await expect(page.getByTestId("link-code")).toHaveCount(0);
		});

		test("without the extension, it gives a code to paste", async ({
			page,
			hudson,
		}) => {
			hudson.post("/extension/links", { token: TOKEN });
			await page.goto("/extension/link");
			await expect(card(page)).toContainText("Install the extension first");
			await card(page).getByRole("button", { name: "Get a link code" }).click();
			await expect(card(page)).toContainText(
				"The extension isn't on this page.",
			);
			await expect(page.getByTestId("link-code")).toHaveText(TOKEN);
			await expect(card(page)).toContainText("It works once.");
		});

		test("when the extension refuses, it says why and gives the code", async ({
			page,
			hudson,
		}) => {
			await fakeExtension(page, {
				ok: false,
				error: "Couldn't reach Keys. Check your connection.",
			});
			hudson.post("/extension/links", { token: TOKEN });
			await page.goto("/extension/link");
			await card(page)
				.getByRole("button", { name: "Link this browser" })
				.click();
			await expect(card(page)).toContainText(
				"The extension said: Couldn't reach Keys. Check your connection.",
			);
			await expect(page.getByTestId("link-code")).toHaveText(TOKEN);
		});

		test("a failed request says why and lets you try again", async ({
			page,
			hudson,
		}) => {
			await fakeExtension(page, { ok: true, displayName: "Ada" });
			hudson.post("/extension/links", fail(503, "Try again soon"));
			await page.goto("/extension/link");
			await card(page)
				.getByRole("button", { name: "Link this browser" })
				.click();
			await expect(card(page).getByRole("alert")).toHaveText("Try again soon");
			await expect(
				card(page).getByRole("button", { name: "Link this browser" }),
			).toBeEnabled();
		});
	});
});

test.describe("settings: browser extension", () => {
	test.use({ account: "member" });
	const section = (page: Page) =>
		page.getByRole("region", { name: "Browser extension" });

	test("with nothing linked, offers to link a browser", async ({ page }) => {
		await page.goto("/settings");
		await expect(section(page).getByTestId("extension-summary")).toHaveText(
			"No browsers linked",
		);
		await expect(
			section(page).getByRole("link", { name: "Link a browser" }),
		).toHaveAttribute("href", "/extension/link");
		await expect(
			section(page).getByRole("button", { name: "Unlink all" }),
		).toHaveCount(0);
	});

	test("shows linked browsers and synced tests, and unlinks them all", async ({
		page,
		hudson,
	}) => {
		hudson.get("/extension/links", {
			browsers: 2,
			lastUsedAt: new Date().toISOString(),
			results: 37,
		});
		await page.goto("/settings");
		await expect(section(page).getByTestId("extension-summary")).toHaveText(
			"2 browsers linked",
		);
		await expect(section(page)).toContainText(
			"37 tests from the extension tune Smart practice.",
		);
		hudson.delete("/extension/links", { unlinked: 2 });
		hudson.get("/extension/links", {
			browsers: 0,
			lastUsedAt: null,
			results: 37,
		});
		await section(page).getByRole("button", { name: "Unlink all" }).click();
		await expect(page.getByText("Every browser is unlinked")).toBeVisible();
		await expect(section(page).getByTestId("extension-summary")).toHaveText(
			"No browsers linked",
		);
		expect(hudson.calls("DELETE", "/extension/links")).toHaveLength(1);
	});
});

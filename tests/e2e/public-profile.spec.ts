import type { Page } from "@playwright/test";
import { ADA, GRACE } from "../fixtures/people";
import { publicDashboard, publicProfile } from "../fixtures/profile";
import { FRIENDSHIP_IDS } from "../fixtures/social";
import type { Hudson } from "../support/hudson";
import { fail } from "../support/hudson";
import { expect, test } from "../support/test";

const identity = (page: Page) => page.getByRole("region", { name: "Profile" });

/** Grace's public profile, and (for signed-in viewers) how you relate. */
function grace(hudson: Hudson, status = "none") {
	hudson
		.get("/user/:handle", ({ params }) =>
			params.handle === GRACE.username || params.handle === GRACE.id
				? publicProfile()
				: fail(404, "User not found"),
		)
		.get("/dashboard/user/:handle", publicDashboard())
		.get(
			"/friend/with/:id",
			status === "none"
				? { status }
				: { status, friendshipId: FRIENDSHIP_IDS.grace },
		);
}

test.describe("public profile", () => {
	test("anyone can see a typist's public numbers", async ({ page, hudson }) => {
		grace(hudson);
		await page.goto(`/u/${GRACE.username}`);
		await expect(
			identity(page).getByRole("heading", { name: "Grace Hopper" }),
		).toBeVisible();
		await expect(identity(page)).toContainText("Found the first bug.");
		await expect(identity(page)).toContainText("Typing since Jun 2026");
		const bests = page.getByRole("table", { name: "Personal bests" });
		await expect(bests.locator("tbody tr")).toHaveCount(2);
		await expect(bests.locator("tbody tr").first()).toContainText("101");
		await expect(page.getByText(/only visible to their\s+owner/)).toBeVisible();
		// No edit, no friend button without an account.
		await expect(
			identity(page).getByRole("button", { name: "Edit profile" }),
		).toHaveCount(0);
		await expect(
			identity(page).getByRole("button", { name: "Add friend" }),
		).toHaveCount(0);
		expect(hudson.calls("GET", "/friend/with/:id")).toHaveLength(0);
	});

	test("shows their race rating", async ({ page, hudson }) => {
		grace(hudson);
		await page.goto(`/u/${GRACE.username}`);
		const rating = identity(page).getByTestId("profile-rating");
		await expect(rating).toContainText("1402");
		await expect(rating).toContainText("Peak 1422 · 35 races");
	});

	test("someone who never raced shows no rating", async ({ page, hudson }) => {
		hudson.get("/user/:handle", {
			...publicProfile(),
			raceRating: 1000,
			ratedRaces: 0,
			peakRating: 1000,
		});
		hudson.get("/dashboard/user/:handle", publicDashboard());
		await page.goto(`/u/${GRACE.username}`);
		await expect(identity(page)).toContainText("Found the first bug.");
		await expect(identity(page).getByTestId("profile-rating")).toHaveCount(0);
	});

	test("an @handle in the address works too", async ({ page, hudson }) => {
		grace(hudson);
		await page.goto(`/u/@${GRACE.username}`);
		await expect(
			identity(page).getByRole("heading", { name: "Grace Hopper" }),
		).toBeVisible();
		expect(hudson.calls("GET", "/user/:handle")[0].params.handle).toBe(
			GRACE.username,
		);
	});

	test("an unknown typist is explained", async ({ page, hudson }) => {
		grace(hudson);
		await page.goto("/u/nobody_here");
		await expect(
			page.getByText("This typist could not be found."),
		).toBeVisible();
	});

	test("badges tab shows what they've earned", async ({ page, hudson }) => {
		grace(hudson);
		await page.goto(`/u/${GRACE.username}`);
		await page.getByRole("tab", { name: "Badges" }).click();
		await expect(page.getByRole("tabpanel", { name: "Badges" })).toContainText(
			/\d+ of \d+ unlocked/,
		);
		// Progress toward locked badges is private.
		expect(hudson.calls("GET", "/user/me/badge-progress")).toHaveLength(0);
	});

	test.describe("signed in", () => {
		test.use({ account: "member" });

		test("adding a friend", async ({ page, hudson }) => {
			grace(hudson);
			hudson.post("/friend/request", () => {
				hudson.get("/friend/with/:id", {
					status: "outgoing",
					friendshipId: FRIENDSHIP_IDS.grace,
				});
				return { status: "outgoing", friendshipId: FRIENDSHIP_IDS.grace };
			});
			await page.goto(`/u/${GRACE.username}`);
			await identity(page).getByRole("button", { name: "Add friend" }).click();
			await expect(page.getByText("Request sent")).toBeVisible();
			expect(hudson.calls("POST", "/friend/request")[0].body).toEqual({
				username: GRACE.username,
			});
			expect(hudson.calls("GET", "/friend/with/:id")[0].params.id).toBe(
				GRACE.id,
			);
			await expect(
				identity(page).getByRole("button", { name: "Cancel request" }),
			).toBeVisible();
		});

		test("cancelling a sent request", async ({ page, hudson }) => {
			grace(hudson, "outgoing");
			await page.goto(`/u/${GRACE.username}`);
			const cancel = identity(page).getByRole("button", {
				name: "Cancel request",
			});
			await expect(cancel).toBeVisible();
			hudson.get("/friend/with/:id", { status: "none" });
			await cancel.click();
			await expect(
				identity(page).getByRole("button", { name: "Add friend" }),
			).toBeVisible();
			expect(hudson.calls("DELETE", "/friend/:id")[0].params.id).toBe(
				FRIENDSHIP_IDS.grace,
			);
		});

		test("accepting their request", async ({ page, hudson }) => {
			grace(hudson, "incoming");
			await page.goto(`/u/${GRACE.username}`);
			await expect(
				identity(page).getByRole("button", { name: "Decline" }),
			).toBeVisible();
			hudson.get("/friend/with/:id", {
				status: "friends",
				friendshipId: FRIENDSHIP_IDS.grace,
			});
			await identity(page).getByRole("button", { name: "Accept" }).click();
			await expect(page.getByText("You're now friends")).toBeVisible();
			await expect(
				identity(page).getByRole("button", { name: "Friends" }),
			).toBeVisible();
		});

		test("removing a friend from the menu", async ({ page, hudson }) => {
			grace(hudson, "friends");
			await page.goto(`/u/${GRACE.username}`);
			await identity(page).getByRole("button", { name: "Friends" }).click();
			hudson.get("/friend/with/:id", { status: "none" });
			await page.getByRole("menuitem", { name: "Remove friend" }).click();
			await expect(
				identity(page).getByRole("button", { name: "Add friend" }),
			).toBeVisible();
			expect(hudson.calls("DELETE", "/friend/:id")).toHaveLength(1);
		});

		test("a failed request is reported", async ({ page, hudson }) => {
			grace(hudson);
			hudson.post("/friend/request", fail(429, "Too many requests today"));
			await page.goto(`/u/${GRACE.username}`);
			await identity(page).getByRole("button", { name: "Add friend" }).click();
			await expect(page.getByText("Too many requests today")).toBeVisible();
			await expect(
				identity(page).getByRole("button", { name: "Add friend" }),
			).toBeEnabled();
		});

		test("your own public page has no friend button", async ({
			page,
			hudson,
		}) => {
			hudson
				.get("/user/:handle", {
					...publicProfile(ADA),
				})
				.get("/dashboard/user/:handle", publicDashboard());
			await page.goto(`/u/${ADA.username}`);
			await expect(
				identity(page).getByRole("heading", { name: "Ada Lovelace" }),
			).toBeVisible();
			await expect(
				identity(page).getByRole("button", { name: /friend/i }),
			).toHaveCount(0);
		});
	});

	test("has no accessibility violations", async ({ page, hudson, a11y }) => {
		grace(hudson);
		await page.goto(`/u/${GRACE.username}`);
		await expect(
			page.getByRole("table", { name: "Personal bests" }).locator("tbody tr"),
		).toHaveCount(2);
		await a11y.check();
	});
});

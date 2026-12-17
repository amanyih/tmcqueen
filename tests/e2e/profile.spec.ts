import type { Page } from "@playwright/test";
import { userMe } from "../fixtures/account";
import { GRACE } from "../fixtures/people";
import { dashboard } from "../fixtures/profile";
import { FRIENDSHIP_IDS, friendList, noFriends } from "../fixtures/social";
import { delayed, fail } from "../support/hudson";
import { expect, test } from "../support/test";

const identity = (page: Page) => page.getByRole("region", { name: "Profile" });
const kpi = (page: Page, label: string) =>
	page.getByRole("term").filter({ hasText: label }).locator("..");

test.describe("profile", () => {
	test("visitors are sent to sign in", async ({ page }) => {
		await page.goto("/profile");
		await expect(page).toHaveURL(/\/login\?callbackURL=%2Fprofile/);
	});

	test.describe("signed in", () => {
		test.use({ account: "member" });

		test("the identity card shows who you are and your progress", async ({
			page,
		}) => {
			await page.goto("/profile");
			const card = identity(page);
			await expect(
				card.getByRole("heading", { level: 1, name: "Ada Lovelace" }),
			).toBeVisible();
			await expect(card).toContainText("@ada_lovelace");
			await expect(card).toContainText("Analytical engine enthusiast.");
			await expect(card).toContainText("Typing since Sep 2026");
			// 2,450 XP: level 4 runs from 1,500 to 2,500.
			await expect(card).toContainText("2,450 XP");
			await expect(card).toContainText("Level 4");
			await expect(card).toContainText("50 to level 5");
			await expect(
				card.getByRole("progressbar", { name: "Progress to next level" }),
			).toHaveAttribute("aria-valuenow", "95");
			await expect(kpi(page, "best").first()).toContainText("92");
			await expect(card).toContainText(/148\s*tests/);
			await expect(card).toContainText("Badges · 3");
			await expect(card).not.toContainText("Unverified");
			await expect(
				card.getByRole("link", { name: "Full history" }),
			).toHaveAttribute("href", "/profile/history");
		});

		test("the identity card shows your race rating, linked to the board", async ({
			page,
		}) => {
			await page.goto("/profile");
			const rating = identity(page).getByTestId("profile-rating");
			await expect(rating).toContainText("Race rating");
			await expect(rating).toContainText("1184");
			await expect(rating).toContainText("Peak 1212 · 31 races");
			await expect(rating).toHaveAttribute("href", "/leaderboard?board=races");
		});

		test("while placing, the card counts the placement races", async ({
			page,
			hudson,
		}) => {
			hudson.get("/user/me", {
				...userMe("member"),
				raceRating: 1030,
				ratedRaces: 3,
				peakRating: 1030,
			});
			await page.goto("/profile");
			await expect(identity(page).getByTestId("profile-rating")).toContainText(
				"Placing: 3 of 5 races",
			);
		});

		test("headline numbers for the last 30 days", async ({ page, hudson }) => {
			await page.goto("/profile");
			await expect(kpi(page, "avg speed")).toContainText("78");
			await expect(kpi(page, "avg speed")).toContainText("up");
			await expect(kpi(page, "avg speed")).toContainText(
				"7d 82 · 30d 80 · all 78",
			);
			await expect(kpi(page, "best speed")).toContainText(
				"All-time best 92 wpm",
			);
			await expect(kpi(page, "accuracy")).toContainText("96.2%");
			await expect(kpi(page, "accuracy")).toContainText(
				"Consistency 75% · raw 84",
			);
			await expect(kpi(page, "practice")).toContainText("148");
			await expect(kpi(page, "practice")).toContainText("last 30 days");
			await expect(kpi(page, "streak")).toContainText("Longest 11");
			const asked = hudson.calls("GET", "/dashboard/me")[0];
			expect(asked.query.get("range")).toBe("30d");
			expect(asked.query.has("tz")).toBe(true);
		});

		test("the races panel leads with your race rating", async ({ page }) => {
			await page.goto("/profile");
			const races = page.getByRole("region", { name: "Races" });
			await expect(
				races.getByRole("term").filter({ hasText: "rating" }).locator(".."),
			).toContainText("1184");
			await expect(races.getByTestId("rating-note")).toHaveText(
				"#7 on the race rating board · peak 1212",
			);
		});

		test("a new racer sees how many races until they place", async ({
			page,
			hudson,
		}) => {
			hudson.get("/dashboard/me", () =>
				dashboard({
					races: {
						...dashboard().races,
						rating: {
							rating: 1024,
							peak: 1024,
							races: 1,
							provisional: true,
							placed: false,
							racesToPlace: 4,
							rank: null,
						},
					},
				}),
			);
			await page.goto("/profile");
			const races = page.getByRole("region", { name: "Races" });
			await expect(races).toContainText("1024?");
			await expect(races.getByTestId("rating-note")).toHaveText(
				"4 more rated races to appear on the rating board · still settling (?)",
			);
		});

		test("filters ask for that slice of your practice", async ({
			page,
			hudson,
		}) => {
			await page.goto("/profile");
			await expect(kpi(page, "avg speed")).toContainText("78");
			const asked = (want: Record<string, string>) =>
				hudson.next("GET", "/dashboard/me", {
					where: (r) =>
						Object.entries(want).every(([k, v]) => r.query.get(k) === v),
				});

			let next = asked({ range: "7d" });
			await page.getByRole("radio", { name: "7d" }).click();
			await next;
			await expect(kpi(page, "practice")).toContainText("last 7 days");

			next = asked({ range: "7d", language: "spanish" });
			await page.getByRole("button", { name: "Language", exact: true }).click();
			await page.getByRole("menuitemradio", { name: /Spanish/ }).click();
			await next;

			next = asked({ range: "7d", language: "spanish", kind: "ranked" });
			await page.getByRole("button", { name: "Practice" }).click();
			await page
				.getByRole("menuitemradio", { name: "Tests that count for bests" })
				.click();
			await next;
		});

		test("the last numbers stay while new ones load", async ({
			page,
			hudson,
		}) => {
			await page.goto("/profile");
			await expect(kpi(page, "avg speed")).toContainText("78");
			hudson.get(
				"/dashboard/me",
				delayed(
					dashboard({ kpis: { ...dashboard().kpis, avgWpm: 81.2 } }),
					1500,
				),
			);
			await page.getByRole("radio", { name: "7d" }).click();
			await expect(page.locator("[aria-busy=true]")).toBeVisible();
			await expect(kpi(page, "avg speed")).toContainText("78");
			await expect(kpi(page, "avg speed")).toContainText("81");
			await expect(page.locator("[aria-busy=true]")).toHaveCount(0);
		});

		test("a failed dashboard says why", async ({ page, hudson }) => {
			hudson.get("/dashboard/me", fail(500, "Stats are rebuilding"));
			await page.goto("/profile");
			await expect(
				page.getByText("Couldn't load these stats: Stats are rebuilding"),
			).toBeVisible();
			// The identity card doesn't depend on it.
			await expect(identity(page)).toContainText("Ada Lovelace");
		});

		test("a failed profile says why", async ({ page, hudson }) => {
			hudson.get("/user/me", fail(500, "Profile service down"));
			await page.goto("/profile");
			await expect(
				page.getByText("Couldn't load your profile: Profile service down"),
			).toBeVisible();
		});

		test.describe("editing", () => {
			test("saves name and bio, then shows them", async ({ page, hudson }) => {
				hudson.patch("/user-data/me", ({ body }) => ({
					...hudson.state.me.UserData,
					...body,
				}));
				await page.goto("/profile");
				await page.getByRole("button", { name: "Edit profile" }).click();
				const dialog = page.getByRole("dialog", { name: "Edit profile" });
				await expect(dialog).toContainText("No changes yet");
				await expect(
					dialog.getByRole("button", { name: "Save changes" }),
				).toBeDisabled();

				await dialog.getByLabel("Display name").fill("Countess Ada");
				await dialog.getByLabel("Bio").fill("First programmer.");
				await expect(dialog).toContainText("Unsaved changes");
				await expect(dialog).toContainText("12/32");
				hudson.get("/user/me", () => ({
					...hudson.state.me,
					UserData: {
						...hudson.state.me.UserData,
						displayName: "Countess Ada",
						bio: "First programmer.",
					},
				}));
				await dialog.getByRole("button", { name: "Save changes" }).click();

				await expect(page.getByText("Profile updated")).toBeVisible();
				await expect(dialog).toBeHidden();
				expect(hudson.calls("PATCH", "/user-data/me")[0].body).toEqual({
					displayName: "Countess Ada",
					bio: "First programmer.",
					avatar: "",
				});
				// Username unchanged: not sent.
				expect(hudson.calls("PATCH", "/user/me/username")).toHaveLength(0);
				await expect(
					identity(page).getByRole("heading", { name: "Countess Ada" }),
				).toBeVisible();
			});

			test("checks a new username before saving it", async ({
				page,
				hudson,
			}) => {
				hudson.get("/user/username-available", ({ query }) => ({
					valid: true,
					available: query.get("u") !== "grace_hopper",
				}));
				hudson.patch("/user/me/username", { username: "countess_ada" });
				hudson.patch("/user-data/me", hudson.state.me.UserData);
				await page.goto("/profile");
				await page.getByRole("button", { name: "Edit profile" }).click();
				const dialog = page.getByRole("dialog", { name: "Edit profile" });
				const username = dialog.getByLabel("Username");
				const save = dialog.getByRole("button", { name: "Save changes" });

				await username.fill("ada");
				await expect(dialog).toContainText(
					"5–20 lowercase letters, numbers or underscores",
				);
				await expect(username).toHaveAttribute("aria-invalid", "true");
				await expect(save).toBeDisabled();

				await username.fill("grace_hopper");
				await expect(dialog).toContainText("That username is taken");
				await expect(save).toBeDisabled();

				await username.fill("@Countess_Ada");
				await expect(dialog).toContainText("Available");
				await expect(
					hudson.next("GET", "/user/username-available", {
						past: true,
						where: (r) => r.query.get("u") === "countess_ada",
					}),
				).resolves.toBeTruthy();
				await save.click();
				await expect(page.getByText("Profile updated")).toBeVisible();
				expect(hudson.calls("PATCH", "/user/me/username")[0].body).toEqual({
					username: "countess_ada",
				});
			});

			test("a failed save keeps the dialog open with the reason", async ({
				page,
				hudson,
			}) => {
				hudson.patch("/user-data/me", fail(400, "Bio contains a link"));
				await page.goto("/profile");
				await page.getByRole("button", { name: "Edit profile" }).click();
				const dialog = page.getByRole("dialog", { name: "Edit profile" });
				await dialog.getByLabel("Bio").fill("see https://example.test");
				await dialog.getByRole("button", { name: "Save changes" }).click();
				await expect(
					page.getByText("Could not save your profile"),
				).toBeVisible();
				await expect(page.getByText("Bio contains a link")).toBeVisible();
				await expect(dialog).toBeVisible();
				await expect(dialog.getByLabel("Bio")).toHaveValue(
					"see https://example.test",
				);
			});

			test("picking an avatar", async ({ page, hudson }) => {
				hudson.patch("/user-data/me", ({ body }) => ({
					...hudson.state.me.UserData,
					...body,
				}));
				await page.goto("/profile");
				await page.getByRole("button", { name: "Edit profile" }).click();
				const dialog = page.getByRole("dialog", { name: "Edit profile" });
				await expect(
					dialog.getByRole("button", { name: "Initials only" }),
				).toHaveAttribute("aria-pressed", "true");
				const car = dialog.getByRole("button", { name: "Race car avatar" });
				await car.click();
				await expect(car).toHaveAttribute("aria-pressed", "true");
				await dialog.getByRole("button", { name: "Save changes" }).click();
				await expect(page.getByText("Profile updated")).toBeVisible();
				expect(hudson.calls("PATCH", "/user-data/me")[0].body.avatar).not.toBe(
					"",
				);
			});
		});

		test("badges: earned, locked, and how close you are", async ({ page }) => {
			await page.goto("/profile");
			await page.getByRole("tab", { name: "Badges" }).click();
			const panel = page.getByRole("tabpanel", { name: "Badges" });
			await expect(panel).toContainText("3 of 7 unlocked");
			await expect(panel).toContainText("43%");
			const supersonic = panel
				.getByRole("listitem")
				.filter({ hasText: "Supersonic" });
			await expect(
				supersonic.getByRole("progressbar", { name: "Supersonic progress" }),
			).toHaveAttribute("aria-valuenow", "92");
			await expect(supersonic).toContainText("92 / 100");
			const overtaker = panel
				.getByRole("listitem")
				.filter({ hasText: "Overtaker" });
			await expect(overtaker.getByRole("progressbar")).toHaveCount(0);
		});

		test("the identity card's badge link opens the badges tab", async ({
			page,
		}) => {
			await page.goto("/profile");
			await identity(page).getByRole("button", { name: "See all" }).click();
			await expect(page.getByRole("tab", { name: "Badges" })).toHaveAttribute(
				"aria-selected",
				"true",
			);
		});

		test.describe("friends", () => {
			const panel = (page: Page) =>
				page.getByRole("tabpanel", { name: "Friends" });

			test("lists requests, friends and sent requests", async ({ page }) => {
				await page.goto("/profile");
				await page.getByRole("tab", { name: "Friends" }).click();
				await expect(panel(page)).toContainText("Requests · 1");
				await expect(panel(page)).toContainText("Friends · 1");
				await expect(panel(page)).toContainText("Sent · 1");
				await expect(
					panel(page).getByRole("link", { name: /Grace Hopper/ }),
				).toHaveAttribute("href", `/u/${GRACE.username}`);
			});

			test("accepting a request", async ({ page, hudson }) => {
				await page.goto("/profile");
				await page.getByRole("tab", { name: "Friends" }).click();
				await expect(panel(page)).toContainText("Requests · 1");
				hudson.get("/friend", () => {
					const list = friendList();
					return {
						...list,
						incoming: [],
						friends: [...list.friends, ...list.incoming],
					};
				});
				await panel(page)
					.getByRole("button", { name: "Accept @linus_t" })
					.click();
				await expect(page.getByText("You're now friends")).toBeVisible();
				expect(
					hudson.calls("POST", `/friend/${FRIENDSHIP_IDS.linus}/accept`),
				).toHaveLength(1);
				await expect(panel(page)).toContainText("Friends · 2");
				await expect(panel(page)).not.toContainText("Requests");
			});

			test("declining, removing and cancelling all end the friendship", async ({
				page,
				hudson,
			}) => {
				await page.goto("/profile");
				await page.getByRole("tab", { name: "Friends" }).click();
				await panel(page)
					.getByRole("button", { name: "Decline @linus_t" })
					.click();
				await panel(page)
					.getByRole("button", { name: "Remove @grace_hopper" })
					.click();
				await panel(page)
					.getByRole("button", { name: "Cancel request to @margaret_h" })
					.click();
				await expect
					.poll(() =>
						hudson.calls("DELETE", "/friend/:id").map((r) => r.params.id),
					)
					.toEqual([
						FRIENDSHIP_IDS.linus,
						FRIENDSHIP_IDS.grace,
						FRIENDSHIP_IDS.margaret,
					]);
			});

			test("adding by username", async ({ page, hudson }) => {
				hudson.get("/friend", noFriends());
				hudson.post("/friend/request", {
					status: "outgoing",
					friendshipId: FRIENDSHIP_IDS.grace,
				});
				await page.goto("/profile");
				await page.getByRole("tab", { name: "Friends" }).click();
				const field = panel(page).getByLabel("Friend's username");
				const add = panel(page).getByRole("button", { name: "Add" });
				await expect(add).toBeDisabled();
				await field.fill("@grace_hopper");
				await add.click();
				await expect(page.getByText("Request sent")).toBeVisible();
				await expect(field).toHaveValue("");
				expect(hudson.calls("POST", "/friend/request")[0].body).toEqual({
					username: "grace_hopper",
				});
			});

			test("an unknown username is reported", async ({ page, hudson }) => {
				hudson.post(
					"/friend/request",
					fail(404, "No player with that username"),
				);
				await page.goto("/profile");
				await page.getByRole("tab", { name: "Friends" }).click();
				const field = panel(page).getByLabel("Friend's username");
				await field.fill("nobody_here");
				await panel(page).getByRole("button", { name: "Add" }).click();
				await expect(
					page.getByText("No player with that username"),
				).toBeVisible();
				await expect(field).toHaveValue("nobody_here");
			});
		});

		test("has no accessibility violations", async ({ page, a11y }) => {
			await page.goto("/profile");
			await expect(kpi(page, "avg speed")).toContainText("78");
			await a11y.check();
		});
	});

	test.describe("unverified", () => {
		test.use({ account: "unverified" });

		test("is marked and asked to verify", async ({ page }) => {
			await page.goto("/profile");
			await expect(identity(page)).toContainText("Unverified");
		});
	});
});

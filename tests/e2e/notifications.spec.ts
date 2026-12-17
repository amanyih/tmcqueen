import type { Page } from "@playwright/test";
import { minutesFromNow } from "../fixtures/people";
import { notifications } from "../fixtures/social";
import { Shell } from "../pages/shell";
import { fail } from "../support/hudson";
import { expect, test } from "../support/test";

const [FRIEND_REQUEST, BADGE, LEVEL] = notifications();

const panel = (page: Page) =>
	page.getByRole("dialog", { name: "Notifications" });
const item = (page: Page, title: string) =>
	panel(page).getByRole("listitem").filter({ hasText: title });

async function openPanel(page: Page) {
	const shell = new Shell(page);
	await page.goto("/typing/practice");
	await expect(shell.notifications).toHaveAccessibleName(
		"Notifications (2 unread)",
	);
	await shell.notifications.click();
	await expect(panel(page)).toBeVisible();
	return shell;
}

test.describe("notifications", () => {
	test("visitors have no bell", async ({ page }) => {
		await page.goto("/typing/practice");
		await expect(new Shell(page).notifications).toHaveCount(0);
	});

	test.describe("signed in", () => {
		test.use({ account: "member" });

		test("the bell counts unread and the panel lists everything", async ({
			page,
		}) => {
			await openPanel(page);
			await expect(panel(page).getByRole("listitem")).toHaveCount(3);
			await expect(item(page, FRIEND_REQUEST.title)).toContainText(
				FRIEND_REQUEST.description,
			);
			await expect(item(page, FRIEND_REQUEST.title)).toContainText("unread");
			await expect(item(page, LEVEL.title)).not.toContainText("unread");
			await expect(
				panel(page).getByRole("button", { name: "Unread 2" }),
			).toBeVisible();
			const earlier = panel(page)
				.locator("section")
				.filter({ has: page.getByRole("heading", { name: "Earlier" }) });
			await expect(earlier).toContainText(LEVEL.title);
		});

		test("a streak reminder says so and opens today's daily", async ({
			page,
			hudson,
		}) => {
			const reminder = {
				id: "n0000000-0000-4000-8000-000000000031",
				title: "Your 6-day streak ends tonight",
				description:
					"Play today's daily challenge before midnight UTC to keep it.",
				type: "ALERT",
				kind: "daily_reminder",
				targetUrl: "/typing/practice?kind=daily",
				readAt: null,
				createdAt: minutesFromNow(-5),
			};
			hudson.get("/notification", [reminder]);
			hudson.get("/notification/unread-count", { count: 1 });
			await page.goto("/about");
			await new Shell(page).notifications.click();
			const row = item(page, reminder.title);
			await expect(row).toContainText("Daily streak");
			hudson.patch(`/notification/${reminder.id}/read`, {});
			await row
				.getByRole("button", { name: new RegExp(`^${reminder.title}`) })
				.click();
			await expect(page).toHaveURL("/typing/practice?kind=daily");
		});

		test("a Grand Prix reminder says so and opens the races page", async ({
			page,
			hudson,
		}) => {
			const note = {
				id: "n0000000-0000-4000-8000-000000000032",
				title: "The Grand Prix lobby is open",
				description: "It starts at 19:00 UTC. Join now to get a seat.",
				type: "ALERT",
				kind: "grand_prix",
				targetUrl: "/typing/race?grandPrix=1",
				readAt: null,
				createdAt: minutesFromNow(-1),
			};
			hudson.get("/notification", [note]);
			hudson.get("/notification/unread-count", { count: 1 });
			await page.goto("/about");
			await new Shell(page).notifications.click();
			const row = item(page, note.title);
			await expect(row).toContainText("Grand Prix");
			hudson.patch(`/notification/${note.id}/read`, {});
			await row
				.getByRole("button", { name: new RegExp(`^${note.title}`) })
				.click();
			await expect(page).toHaveURL("/typing/race?grandPrix=1");
		});

		test("rating news names the rating and opens the rating board", async ({
			page,
			hudson,
		}) => {
			const peak = {
				id: "n0000000-0000-4000-8000-000000000041",
				title: "New best rating: 1240",
				description: "Up from 1212. See where you stand on the board.",
				type: "SUCCESS",
				kind: "rating_peak",
				targetUrl: "/leaderboard?board=races",
				readAt: null,
				createdAt: minutesFromNow(-1),
			};
			const placed = {
				...peak,
				id: "n0000000-0000-4000-8000-000000000042",
				title: "You're rated: 1040",
				description:
					"Five races in, you are on the race rating board. See where you stand.",
				kind: "rating_placed",
				createdAt: minutesFromNow(-60),
			};
			hudson.get("/notification", [peak, placed]);
			hudson.get("/notification/unread-count", { count: 2 });
			await page.goto("/about");
			await new Shell(page).notifications.click();
			await expect(item(page, placed.title)).toContainText("Race rating");
			const row = item(page, peak.title);
			await expect(row).toContainText("Race rating");
			hudson.patch(`/notification/${peak.id}/read`, {});
			await row
				.getByRole("button", { name: new RegExp(`^${peak.title}`) })
				.click();
			await expect(page).toHaveURL("/leaderboard?board=races");
		});

		test("the unread tab hides what you've read", async ({ page }) => {
			await openPanel(page);
			const unread = panel(page).getByRole("button", { name: "Unread 2" });
			await unread.click();
			await expect(unread).toHaveAttribute("aria-pressed", "true");
			await expect(panel(page).getByRole("listitem")).toHaveCount(2);
			await expect(item(page, LEVEL.title)).toHaveCount(0);
		});

		test("opening one marks it read and goes to it", async ({
			page,
			hudson,
		}) => {
			await openPanel(page);
			await item(page, BADGE.title)
				.getByRole("button", { name: new RegExp(`^${BADGE.title}`) })
				.click();
			await expect(page).toHaveURL("/profile");
			expect(
				hudson.calls("PATCH", `/notification/${BADGE.id}/read`),
			).toHaveLength(1);
			await expect(panel(page)).toBeHidden();
		});

		test("opening a read one doesn't mark it again", async ({
			page,
			hudson,
		}) => {
			await openPanel(page);
			await item(page, LEVEL.title)
				.getByRole("button", { name: new RegExp(`^${LEVEL.title}`) })
				.click();
			await expect(page).toHaveURL("/profile");
			expect(hudson.calls("PATCH", "/notification/:id/read")).toHaveLength(0);
		});

		test("mark all as read clears the count", async ({ page, hudson }) => {
			const shell = await openPanel(page);
			hudson.get("/notification", () =>
				notifications().map((n) => ({
					...n,
					readAt: n.readAt ?? new Date().toISOString(),
				})),
			);
			await panel(page)
				.getByRole("button", { name: "Mark all as read" })
				.click();
			expect(hudson.calls("PATCH", "/notification/read-all")).toHaveLength(1);
			await expect(shell.notifications).toHaveAccessibleName("Notifications");
			await expect(
				panel(page).getByRole("button", { name: "Mark all as read" }),
			).toBeDisabled();
			await panel(page).getByRole("button", { name: "Unread" }).click();
			await expect(panel(page)).toContainText("You're all caught up");
		});

		test("dismissing removes it", async ({ page, hudson }) => {
			hudson.delete("/notification/:id", {});
			await openPanel(page);
			hudson.get("/notification", () =>
				notifications().filter((n) => n.id !== BADGE.id),
			);
			await panel(page)
				.getByRole("button", { name: `Dismiss "${BADGE.title}"` })
				.click();
			await expect(item(page, BADGE.title)).toHaveCount(0);
			expect(hudson.calls("DELETE", "/notification/:id")[0].params.id).toBe(
				BADGE.id,
			);
		});

		test("accepting a friend request from the panel", async ({
			page,
			hudson,
		}) => {
			hudson.post("/notification/:id/accept", { state: "accepted" });
			await openPanel(page);
			hudson.get("/notification", () =>
				notifications().map((n) =>
					n.id === FRIEND_REQUEST.id
						? {
								...n,
								readAt: new Date().toISOString(),
								action: { type: "friend_request", state: "accepted" },
							}
						: n,
				),
			);
			await item(page, FRIEND_REQUEST.title)
				.getByRole("button", { name: "Accept", exact: true })
				.click();
			await expect(page.getByText("Friend request accepted")).toBeVisible();
			expect(
				hudson.calls("POST", "/notification/:id/accept")[0].params.id,
			).toBe(FRIEND_REQUEST.id);
			await expect(item(page, FRIEND_REQUEST.title)).toContainText(
				"You're friends now",
			);
			await expect(
				item(page, FRIEND_REQUEST.title).getByRole("button", {
					name: "Accept",
					exact: true,
				}),
			).toHaveCount(0);
		});

		test("a failed answer is reported", async ({ page, hudson }) => {
			hudson.post(
				"/notification/:id/decline",
				fail(409, "That request was withdrawn"),
			);
			await openPanel(page);
			await item(page, FRIEND_REQUEST.title)
				.getByRole("button", { name: "Decline" })
				.click();
			await expect(page.getByText("That didn't work")).toBeVisible();
			await expect(page.getByText("That request was withdrawn")).toBeVisible();
		});

		test("joining from a race invite goes to the race", async ({
			page,
			hudson,
		}) => {
			const invite = {
				id: "n0000000-0000-4000-8000-000000000009",
				title: "Grace Hopper invited you to a race",
				description: "Copper Grand Prix · 25 words",
				type: "INFO",
				kind: "race_invite",
				targetUrl: "/typing/race/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
				readAt: null,
				createdAt: minutesFromNow(-1),
				action: { type: "race_invite", state: "pending" },
			};
			hudson.get("/notification", [invite]);
			hudson.post("/notification/:id/accept", {
				state: "joined",
				targetUrl: "/typing/race/cccccccc-cccc-4ccc-8ccc-cccccccccccc",
			});
			// Don't follow into the race room itself.
			await page.route("**/typing/race/cccccccc-*", (route) =>
				route.fulfill({ body: "race" }),
			);
			await page.goto("/typing/practice");
			await new Shell(page).notifications.click();
			await item(page, invite.title)
				.getByRole("button", { name: "Join" })
				.click();
			await expect(page).toHaveURL(
				"/typing/race/cccccccc-cccc-4ccc-8ccc-cccccccccccc",
			);
		});

		test("a new notification pops up live", async ({
			page,
			hudson,
			sockets,
		}) => {
			const shell = new Shell(page);
			await page.goto("/typing/practice");
			await expect(shell.notifications).toHaveAccessibleName(
				"Notifications (2 unread)",
			);
			const fresh = {
				id: "n0000000-0000-4000-8000-000000000010",
				title: "Linus Torvalds accepted your friend request",
				description: "You can now race each other.",
				type: "SUCCESS",
				kind: "friend_accepted",
				targetUrl: "/u/linus_t",
				readAt: null,
				createdAt: new Date().toISOString(),
			};
			hudson.get("/notification", () => [fresh, ...notifications()]);
			await sockets.of("notifications").waitForConnection();
			sockets.of("notifications").emit("notification:changed");
			await expect(shell.notifications).toHaveAccessibleName(
				"Notifications (3 unread)",
			);
			await expect(page.locator("[data-sonner-toast]")).toContainText(
				fresh.title,
			);
			// Ones already there when the page opened don't pop up.
			await expect(page.locator("[data-sonner-toast]")).not.toContainText(
				BADGE.title,
			);
		});

		test("nothing yet", async ({ page, hudson }) => {
			hudson.get("/notification", []);
			await page.goto("/typing/practice");
			const shell = new Shell(page);
			await expect(shell.notifications).toHaveAccessibleName("Notifications");
			await shell.notifications.click();
			await expect(panel(page)).toContainText("Nothing here yet");
		});

		test("a failed list says so", async ({ page, hudson }) => {
			hudson.get("/notification", fail(500, "down"));
			await page.goto("/typing/practice");
			await new Shell(page).notifications.click();
			await expect(panel(page)).toContainText("Couldn't load notifications.");
		});

		test("the panel has no accessibility violations", async ({
			page,
			a11y,
		}) => {
			await openPanel(page);
			await a11y.check(panel(page));
		});
	});
});

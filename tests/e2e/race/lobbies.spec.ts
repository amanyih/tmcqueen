import type { Page } from "@playwright/test";
import { RACE_ID, raceListItem, raceState } from "../../fixtures/race";
import { delayed, fail } from "../../support/hudson";
import { expect, test } from "../../support/test";

const openLobbies = (page: Page) =>
	page.getByRole("region", { name: "Open lobbies" });
const onTrack = (page: Page) =>
	page.getByRole("region", { name: "On track now" });
const filters = (page: Page) => page.getByRole("region", { name: "Filter" });

test.describe("race lobbies", () => {
	test("splits open lobbies from races on track", async ({ page }) => {
		await page.goto("/typing/race");
		await expect(
			page.getByRole("heading", { level: 1, name: "Races" }),
		).toBeVisible();
		const open = openLobbies(page).getByRole("link");
		await expect(open).toHaveCount(1);
		await expect(open.first()).toHaveAccessibleName(
			"Copper Grand Prix, Open, 2 racers",
		);
		await expect(open.first()).toHaveAttribute(
			"href",
			`/typing/race/${RACE_ID}`,
		);
		await expect(open.first()).toContainText("Grace Hopper · @grace_hopper");
		await expect(open.first()).toContainText("Join");
		await expect(open.first()).toContainText("~88 wpm grid");

		const live = onTrack(page).getByRole("link");
		await expect(live).toHaveCount(1);
		await expect(live.first()).toHaveAccessibleName(
			"Desert Showdown, Live, 1 racers",
		);
		await expect(live.first()).toContainText("First across ≥90%");
	});

	test("shows the live pulse", async ({ page }) => {
		await page.goto("/typing/race");
		const stat = (label: string) =>
			page.getByRole("term").filter({ hasText: label }).locator("..");
		await expect(stat("open lobbies")).toContainText("8");
		await expect(stat("racing now")).toContainText("2");
		await expect(stat("online")).toContainText("17");
		await expect(stat("races today")).toContainText("211");
		await expect(stat("fastest today")).toContainText("131");
		await expect(stat("fastest today")).toContainText("wpm · Grace Hopper");
		const winners = page
			.getByRole("region", { name: "Latest winners" })
			.getByRole("link");
		await expect(winners).toHaveCount(2);
		await expect(winners.first()).toContainText("Grace Hopper");
	});

	test("filters are sent to hudson", async ({ page, hudson }) => {
		await page.goto("/typing/race");
		await expect(openLobbies(page).getByRole("link")).toHaveCount(1);
		const asked = (want: Record<string, string>) =>
			hudson.next("GET", "/race", {
				where: (r) =>
					Object.entries(want).every(([k, v]) => r.query.get(k) === v),
			});

		let next = asked({ status: "open" });
		await filters(page).getByRole("radio", { name: "Open" }).click();
		await next;

		next = asked({ status: "open", winRule: "PRECISION" });
		await filters(page)
			.getByRole("group", { name: "Winner" })
			.getByRole("button", { name: "Precision" })
			.click();
		await next;

		next = asked({
			status: "open",
			winRule: "PRECISION",
			minWords: "26",
			maxWords: "75",
		});
		await filters(page)
			.getByRole("group", { name: "Length" })
			.getByRole("button", { name: "26–75" })
			.click();
		await next;

		next = asked({ q: "grace" });
		await page.getByLabel("Search races").fill("grace");
		await next;
	});

	test("with no match, offers to clear the filters", async ({
		page,
		hudson,
	}) => {
		await page.goto("/typing/race");
		await expect(openLobbies(page).getByRole("link")).toHaveCount(1);
		hudson.get("/race", []);
		await filters(page)
			.getByRole("group", { name: "Winner" })
			.getByRole("button", { name: "Speed" })
			.click();
		await expect(openLobbies(page)).toContainText("No lobbies match");
		hudson.get("/race", [raceListItem()]);
		const cleared = hudson.next("GET", "/race", {
			where: (r) => !r.query.has("winRule"),
		});
		await openLobbies(page)
			.getByRole("button", { name: "Clear filters" })
			.click();
		await cleared;
		await expect(openLobbies(page).getByRole("link")).toHaveCount(1);
	});

	test("with no lobbies at all, suggests starting one", async ({
		page,
		hudson,
	}) => {
		hudson.get("/race", []);
		await page.goto("/typing/race");
		await expect(openLobbies(page)).toContainText("No open lobbies");
		await expect(
			openLobbies(page).getByRole("button", { name: "Quick race" }),
		).toBeVisible();
		await expect(
			openLobbies(page).getByRole("button", { name: "New lobby" }),
		).toBeVisible();
		await expect(onTrack(page)).toHaveCount(0);
	});

	test("a failed list says why", async ({ page, hudson }) => {
		hudson.get("/race", fail(503, "Race service is restarting"));
		await page.goto("/typing/race");
		await expect(
			page.getByText("Couldn't load races: Race service is restarting"),
		).toBeVisible();
	});

	test("visitors are told signing in tracks their races", async ({ page }) => {
		await page.goto("/typing/race");
		await expect(
			page.getByRole("region", { name: "Your racing" }),
		).toContainText("Sign in to track races, wins and podiums.");
	});

	test.describe("starting a race", () => {
		const created = raceState({
			id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
			name: "Fresh Lobby",
		});

		test("a visitor becomes a guest and lands in the new lobby", async ({
			page,
			hudson,
			auth,
			sockets,
		}) => {
			sockets.of("race").answer("race:watch", { ok: true, data: created });
			hudson
				.get(`/race/${created.id}`, created)
				.get(`/race/${created.id}/messages`, []);
			hudson.post("/race", created);
			await page.goto("/typing/race");
			await page
				.getByRole("region", { name: "Start a race" })
				.getByRole("button", { name: "Create a race" })
				.click();
			await expect(page).toHaveURL(`/typing/race/${created.id}`);
			expect(auth.calls("sign-in/anonymous")).toHaveLength(1);
			expect(hudson.calls("POST", "/race")[0].body).toEqual({
				template: "classic",
			});
		});

		test.describe("signed in", () => {
			test.use({ account: "member" });

			test("'Invite friends' opens the lobby on its invite panel", async ({
				page,
				hudson,
				auth,
				sockets,
			}) => {
				sockets.of("race").answer("race:watch", { ok: true, data: created });
				hudson
					.get(`/race/${created.id}`, created)
					.get(`/race/${created.id}/messages`, []);
				hudson.post("/race", created);
				await page.goto("/typing/race");
				await page
					.getByRole("region", { name: "Start a race" })
					.getByRole("button", { name: "Invite friends" })
					.click();
				await expect(page).toHaveURL(`/typing/race/${created.id}?invite=1`);
				expect(auth.calls("sign-in/anonymous")).toHaveLength(0);
			});

			test("quick race asks matchmaking for a seat", async ({
				page,
				hudson,
				sockets,
			}) => {
				const quick = { ...created, quick: true };
				sockets.of("race").answer("race:watch", { ok: true, data: quick });
				hudson
					.get(`/race/${created.id}`, quick)
					.get(`/race/${created.id}/messages`, []);
				hudson.post("/race/quick", quick);
				await page.goto("/typing/race");
				await page
					.getByRole("region", { name: "Start a race" })
					.getByRole("button", { name: "Quick race" })
					.click();
				await expect(page).toHaveURL(`/typing/race/${created.id}`);
			});

			test("a format card opens a lobby with that template", async ({
				page,
				hudson,
				sockets,
			}) => {
				sockets.of("race").answer("race:watch", { ok: true, data: created });
				hudson
					.get(`/race/${created.id}`, created)
					.get(`/race/${created.id}/messages`, []);
				hudson.post("/race", created);
				await page.goto("/typing/race");
				await page
					.getByRole("region", { name: "Race formats" })
					.getByRole("button", { name: /^New Photo Finish lobby/ })
					.click();
				await expect(page).toHaveURL(`/typing/race/${created.id}`);
				expect(hudson.calls("POST", "/race")[0].body).toEqual({
					template: "photo-finish",
				});
			});

			test("buttons wait while the lobby is made", async ({ page, hudson }) => {
				hudson.post("/race", delayed(created, 60_000));
				await page.goto("/typing/race");
				const rail = page.getByRole("region", { name: "Start a race" });
				await rail.getByRole("button", { name: "Create a race" }).click();
				await expect(
					rail.getByRole("button", { name: "Create a race" }),
				).toBeDisabled();
				await expect(
					rail.getByRole("button", { name: "Quick race" }),
				).toBeDisabled();
			});

			test("a failure is reported and the buttons come back", async ({
				page,
				hudson,
			}) => {
				hudson.post("/race", fail(429, "Too many races, slow down"));
				await page.goto("/typing/race");
				const rail = page.getByRole("region", { name: "Start a race" });
				await rail.getByRole("button", { name: "Create a race" }).click();
				await expect(page.getByText("Could not create a race")).toBeVisible();
				await expect(page.getByText("Too many races, slow down")).toBeVisible();
				await expect(
					rail.getByRole("button", { name: "Create a race" }),
				).toBeEnabled();
				await expect(page).toHaveURL("/typing/race");
			});

			test("shows your race rating and links to the rating board", async ({
				page,
			}) => {
				await page.goto("/typing/race");
				const rating = page
					.getByRole("region", { name: "Your racing" })
					.getByTestId("my-rating");
				await expect(rating).toContainText("1184");
				await expect(rating).toContainText("#7 on the board");
				await expect(rating).toContainText("peak 1212");
				await expect(rating).toHaveAttribute(
					"href",
					"/leaderboard?board=races",
				);
			});

			test("shows your racing record and recent races", async ({ page }) => {
				await page.goto("/typing/race");
				const mine = page.getByRole("region", { name: "Your racing" });
				await expect(mine).toContainText(/races\s*31/);
				await expect(mine).toContainText(/wins\s*9/);
				await expect(mine).toContainText(/win rate\s*31%/);
				await expect(mine).toContainText(/avg place\s*2\.1/);
				const recent = mine.getByRole("link", { name: /Copper Grand Prix/ });
				await expect(recent).toContainText("1/3 · 104");
				await expect(
					mine.getByRole("link", { name: "All your races →" }),
				).toHaveAttribute("href", "/profile/history?tab=races");
			});
		});
	});

	test("the start line races the latest winners' ghosts, fastest first", async ({
		page,
	}) => {
		await page.goto("/typing/race");
		const start = page.getByRole("region", { name: "Start a race" });
		await expect(start).toContainText("17 racers online");
		const lanes = page.getByTestId("demo-track").locator("li");
		await expect(lanes).toHaveCount(4);
		await expect(lanes.nth(0)).toContainText("Grace Hopper");
		await expect(lanes.nth(0)).toContainText("119");
		await expect(lanes.nth(1)).toContainText("You");
		await expect(lanes.nth(2)).toContainText("Linus Torvalds");
		await expect(lanes.nth(3)).toContainText("Ghost");
	});

	test("today's daily is one click away", async ({ page }) => {
		await page.goto("/typing/race");
		const daily = page.getByRole("region", { name: "Daily challenge" });
		await expect(daily).toContainText("Not played today");
		await expect(
			daily.getByRole("link", { name: "Play today's daily" }),
		).toHaveAttribute("href", "/typing/practice?kind=daily");
	});

	test("done today, the daily card opens the board", async ({ page }) => {
		const today = new Date().toISOString().slice(0, 10);
		await page.addInitScript(
			(day) => localStorage.setItem("keys:daily-days", JSON.stringify([day])),
			today,
		);
		await page.goto("/typing/race");
		const daily = page.getByRole("region", { name: "Daily challenge" });
		await expect(daily).toContainText("Done for today");
		await expect(daily).toContainText("1-day streak");
		await expect(
			daily.getByRole("link", { name: "See today's board" }),
		).toHaveAttribute("href", "/daily");
	});

	test("has no accessibility violations", async ({ page, a11y }) => {
		await page.goto("/typing/race");
		await expect(openLobbies(page).getByRole("link")).toHaveCount(1);
		await a11y.check();
	});
});

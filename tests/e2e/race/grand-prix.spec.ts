import type { Page } from "@playwright/test";
import {
	grandPrix,
	ME,
	openGrandPrix,
	participant,
	RACE_ID,
	raceState,
} from "../../fixtures/race";
import { fail } from "../../support/hudson";
import { RaceRoom } from "../../support/race-room";
import { expect, test } from "../../support/test";

const card = (page: Page) =>
	page.getByRole("region", { name: "Daily Grand Prix" });

test.describe("daily Grand Prix", () => {
	test("before the lobby opens: when, a countdown and the last winner", async ({
		page,
	}) => {
		await page.goto("/typing/race");
		const gp = card(page);
		await expect(gp).toContainText(/Daily Grand Prix · \d\d:\d\d UTC/);
		await expect(gp.getByTestId("grand-prix-clock")).toHaveText(
			/^Lobby opens in (1h 59m|2h 0m)$/,
		);
		await expect(gp).toContainText("6 asked to be reminded.");
		const last = gp.getByTestId("grand-prix-last");
		await expect(last).toContainText("Grace Hopper");
		await expect(last).toContainText("118 wpm");
		await expect(last).toHaveAttribute(
			"href",
			"/typing/race/dddddddd-dddd-4ddd-8ddd-dddddddddddd",
		);
	});

	test("visitors are asked to sign in for a reminder", async ({ page }) => {
		await page.goto("/typing/race");
		await expect(
			card(page).getByRole("link", { name: "Sign in for a reminder" }),
		).toHaveAttribute("href", "/login?callbackURL=/typing/race");
	});

	test.describe("signed in", () => {
		test.use({ account: "member" });

		test("asks for a reminder, then can turn it off", async ({
			page,
			hudson,
		}) => {
			hudson.post("/grand-prix/remind", { reminded: true });
			await page.goto("/typing/race");
			await card(page).getByRole("button", { name: "Remind me" }).click();
			expect(
				(await hudson.next("POST", "/grand-prix/remind", { past: true })).body,
			).toEqual({ on: true });
			await expect(
				page.getByText("We'll let you know when the lobby opens"),
			).toBeVisible();

			hudson.get("/grand-prix", grandPrix({ reminded: true }));
			hudson.post("/grand-prix/remind", { reminded: false });
			await page.reload();
			await card(page).getByRole("button", { name: "Reminder on" }).click();
			await expect(page.getByText("Reminder turned off")).toBeVisible();
			expect(hudson.calls("POST", "/grand-prix/remind").at(-1)?.body).toEqual({
				on: false,
			});
		});

		test("a failed reminder says why", async ({ page, hudson }) => {
			hudson.post("/grand-prix/remind", fail(503, "Try again soon"));
			await page.goto("/typing/race");
			await card(page).getByRole("button", { name: "Remind me" }).click();
			await expect(page.getByText("Could not save the reminder")).toBeVisible();
			await expect(page.getByText("Try again soon")).toBeVisible();
		});
	});

	test.describe("lobby open", () => {
		test.use({ account: "member" });

		test("shows the start countdown and joins", async ({
			page,
			hudson,
			sockets,
		}) => {
			hudson.get("/grand-prix", openGrandPrix(9));
			const lobby = raceState({ quick: true, grandPrix: "2026-12-17" });
			hudson.post("/grand-prix/join", lobby);
			hudson
				.get(`/race/${RACE_ID}`, lobby)
				.get(`/race/${RACE_ID}/messages`, []);
			sockets.of("race").answer("race:watch", { ok: true, data: lobby });
			await page.goto("/typing/race");
			const gp = card(page);
			await expect(gp.getByTestId("grand-prix-clock")).toHaveText(
				/^Starts in (8:5\d|9:00)$/,
			);
			await expect(gp).toContainText("3 racers in the lobby.");
			await gp.getByRole("button", { name: "Join the Grand Prix" }).click();
			await expect(page).toHaveURL(`/typing/race/${RACE_ID}`);
		});

		test("already in: goes back to the lobby", async ({ page, hudson }) => {
			hudson.get("/grand-prix", openGrandPrix(9, { joined: true }));
			await page.goto("/typing/race");
			await expect(
				card(page).getByRole("link", { name: "Back to the lobby" }),
			).toHaveAttribute("href", `/typing/race/${RACE_ID}`);
		});

		test("from the reminder (?grandPrix=1) it joins straight away", async ({
			page,
			hudson,
			sockets,
		}) => {
			hudson.get("/grand-prix", openGrandPrix(9));
			const lobby = raceState({ quick: true, grandPrix: "2026-12-17" });
			hudson.post("/grand-prix/join", lobby);
			hudson
				.get(`/race/${RACE_ID}`, lobby)
				.get(`/race/${RACE_ID}/messages`, []);
			sockets.of("race").answer("race:watch", { ok: true, data: lobby });
			await page.goto("/typing/race?grandPrix=1");
			await expect(page).toHaveURL(`/typing/race/${RACE_ID}`);
			expect(hudson.calls("POST", "/grand-prix/join")).toHaveLength(1);
		});

		test("a failed join says why", async ({ page, hudson }) => {
			hudson.get("/grand-prix", openGrandPrix(9));
			hudson.post("/grand-prix/join", fail(400, "This race is full"));
			await page.goto("/typing/race");
			await card(page)
				.getByRole("button", { name: "Join the Grand Prix" })
				.click();
			await expect(
				page.getByText("Could not join the Grand Prix"),
			).toBeVisible();
			await expect(page.getByText("This race is full")).toBeVisible();
		});
	});

	test("while racing, offers to watch", async ({ page, hudson }) => {
		hudson.get("/grand-prix", openGrandPrix(-1, { state: "racing" }));
		await page.goto("/typing/race");
		await expect(card(page).getByTestId("grand-prix-clock")).toHaveText(
			"Racing now",
		);
		await expect(
			card(page).getByRole("link", { name: "Watch" }),
		).toHaveAttribute("href", `/typing/race/${RACE_ID}`);
	});

	test("a Grand Prix nobody came to says so", async ({ page, hudson }) => {
		hudson.get(
			"/grand-prix",
			openGrandPrix(-2, { state: "cancelled", racers: 0 }),
		);
		await page.goto("/typing/race");
		await expect(card(page)).toContainText(
			"Nobody was in the lobby at the start. Same time tomorrow.",
		);
	});

	test.describe("in the lobby", () => {
		test.use({ account: "member" });

		test("counts down in minutes and has no start button, even for whoever opened it", async ({
			page,
			hudson,
			sockets,
		}) => {
			const room = new RaceRoom(hudson, sockets, {
				host: ME,
				participants: [participant(ME)],
				quick: true,
				grandPrix: "2026-12-17",
				quickStartAt: new Date(Date.now() + 9 * 60_000).toISOString(),
			});
			await page.goto(room.url);
			const lobby = page.getByRole("region", { name: "Daily Grand Prix" });
			await expect(lobby).toContainText(/Starts in (8:5\d|9:00)/);
			await expect(lobby).toContainText("Ghost seat");
			await expect(
				lobby.getByRole("button", { name: "Start now" }),
			).toHaveCount(0);
		});
	});
});

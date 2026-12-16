import type { Page } from "@playwright/test";
import { GRACE, LINUS } from "../../fixtures/people";
import {
	GRACE_RACER,
	LINUS_RACER,
	ME,
	participant,
	RACE_ID,
	RACE_TEXT,
	REMATCH_ID,
	result,
} from "../../fixtures/race";
import { fail } from "../../support/hudson";
import { RaceRoom } from "../../support/race-room";
import { expect, test } from "../../support/test";

const status = (page: Page) => page.getByTestId("race-status");
const grid = (page: Page) =>
	page.getByRole("heading", { name: /^Starting grid/ });
const chat = (page: Page) => page.getByLabel("Chat message");

/** Types the whole race text into the race input. */
async function typeRace(page: Page, text = RACE_TEXT) {
	const input = page.getByLabel("Typing race input");
	await expect(input).toBeEnabled();
	await input.focus();
	await page.keyboard.type(text, { delay: 5 });
}

test.describe("race room", () => {
	test.describe("opened from a link", () => {
		test("a visitor gets a guest identity and only watches", async ({
			page,
			hudson,
			auth,
			sockets,
		}) => {
			const room = new RaceRoom(hudson, sockets);
			await page.goto(room.url);
			await expect(
				page.getByRole("heading", { name: "Join Copper Grand Prix?" }),
			).toBeVisible();
			await expect(page.getByText(/Hosted by Grace Hopper/)).toContainText(
				"1/50 on the grid",
			);
			expect(auth.calls("sign-in/anonymous")).toHaveLength(1);
			expect(await room.socket.received("race:watch")).toEqual({
				raceId: RACE_ID,
			});
			await expect(status(page)).toHaveText("Lobby open");
			expect(room.socket.sent("race:join")).toHaveLength(0);
			await expect(chat(page)).toBeDisabled();
			await expect(chat(page)).toHaveAttribute(
				"placeholder",
				"Join the race to chat",
			);
		});

		test("joining puts you on the grid", async ({ page, hudson, sockets }) => {
			const room = new RaceRoom(hudson, sockets);
			await page.goto(room.url);
			await page.getByRole("button", { name: "Join race" }).click();
			await expect(grid(page)).toContainText("2 racers");
			expect(await room.socket.received("race:join")).toEqual({
				raceId: RACE_ID,
			});
			const seat = page
				.getByRole("region", { name: "Lobby" })
				.getByRole("listitem")
				.filter({ hasText: "you" });
			await expect(seat).toBeVisible();
			// Only the host starts the race.
			await expect(
				page.getByRole("button", { name: "Start race" }),
			).toHaveCount(0);
			await expect(
				page.getByRole("button", { name: "Waiting for the host" }),
			).toBeDisabled();
			await expect(chat(page)).toBeEnabled();
		});

		test("?join=1 joins straight away", async ({ page, hudson, sockets }) => {
			const room = new RaceRoom(hudson, sockets);
			await page.goto(`${room.url}?join=1`);
			await expect(grid(page)).toContainText("2 racers");
			expect(room.socket.sent("race:join")).toHaveLength(1);
		});

		test("a refused join says why", async ({ page, hudson, sockets }) => {
			const room = new RaceRoom(hudson, sockets);
			room.socket.answer("race:join", {
				ok: false,
				error: "This race has already started",
			});
			await page.goto(room.url);
			await page.getByRole("button", { name: "Join race" }).click();
			await expect(page.getByText("Could not join")).toBeVisible();
			await expect(
				page.getByText("This race has already started"),
			).toBeVisible();
			await expect(
				page.getByRole("button", { name: "Join race" }),
			).toBeEnabled();
		});

		test("a full race can only be watched", async ({
			page,
			hudson,
			sockets,
		}) => {
			const full = Array.from({ length: 50 }, (_, i) =>
				participant({
					...LINUS_RACER,
					id: `f0000000-0000-4000-8000-${String(i).padStart(12, "0")}`,
					displayName: `Racer ${i}`,
				}),
			);
			const room = new RaceRoom(hudson, sockets, { participants: full });
			await page.goto(room.url);
			await expect(
				page.getByText("This race is full (50 racers). You can watch it live."),
			).toBeVisible();
			await expect(
				page.getByRole("button", { name: "Join race" }),
			).toBeDisabled();
		});

		test("a missing race is explained", async ({ page, hudson, sockets }) => {
			new RaceRoom(hudson, sockets);
			await page.goto("/typing/race/dddddddd-dddd-4ddd-8ddd-dddddddddddd");
			await expect(
				page.getByRole("heading", { name: "This race is gone" }),
			).toBeVisible();
			await expect(
				page.getByRole("link", { name: "Find a race" }),
			).toHaveAttribute("href", "/typing/race");
		});

		test("an unreachable race server is explained", async ({
			page,
			hudson,
			sockets,
		}) => {
			hudson
				.get("/race/:id", fail(503, "Service unavailable"))
				.get("/race/:id/messages", fail(503, "Service unavailable"));
			sockets.accepting = false;
			await page.goto(`/typing/race/${RACE_ID}`);
			await expect(
				page.getByRole("heading", { name: "Couldn't connect to this race" }),
			).toBeVisible();
		});

		test("if opening the race as a guest fails, says so", async ({
			page,
			auth,
		}) => {
			auth.on("sign-in/anonymous", () => ({ status: 500, body: {} }));
			await page.goto(`/typing/race/${RACE_ID}`);
			await expect(
				page.getByText(
					"Couldn't open the race. Check your connection and reload.",
				),
			).toBeVisible();
		});
	});

	test.describe("as the host", () => {
		test.use({ account: "member" });

		const mine = () => ({
			host: ME,
			participants: [participant(ME)],
		});

		test("can't start alone, starts once someone joins", async ({
			page,
			hudson,
			sockets,
		}) => {
			const room = new RaceRoom(hudson, sockets, mine());
			await page.goto(room.url);
			const start = page.getByRole("button", { name: "Start race" });
			await expect(start).toBeDisabled();

			room.update({
				participants: [participant(ME), participant(GRACE_RACER)],
			});
			await expect(grid(page)).toContainText("2 racers");
			await start.click();
			await room.socket.received("race:start");
			await expect(status(page)).toHaveText("Starting");
			await expect(page.getByTestId("countdown")).toBeVisible();
			await expect(
				page.getByRole("dialog", { name: "Racing: Copper Grand Prix" }),
			).toBeVisible();
		});

		test("a refused start says why", async ({ page, hudson, sockets }) => {
			const room = new RaceRoom(hudson, sockets, {
				host: ME,
				participants: [participant(ME), participant(GRACE_RACER)],
			});
			room.socket.answer("race:start", {
				ok: false,
				error: "Everyone left",
			});
			await page.goto(room.url);
			await page.getByRole("button", { name: "Start race" }).click();
			await expect(page.getByText("Could not start the race")).toBeVisible();
			await expect(page.getByText("Everyone left")).toBeVisible();
			await expect(status(page)).toHaveText("Lobby open");
		});

		test("changes to the setup are saved", async ({
			page,
			hudson,
			sockets,
		}) => {
			const room = new RaceRoom(hudson, sockets, mine());
			await page.goto(room.url);
			const setup = page.getByRole("region", { name: "Race setup" });
			await setup.getByRole("radio", { name: "50 words" }).click();
			expect(
				(await hudson.next("PATCH", "/race/:id", { past: true })).body,
			).toEqual({ subMode: 50 });
			await expect(
				page.getByRole("region", { name: "Race", exact: true }),
			).toContainText("50 words");
		});

		test("a setup change that fails is reported", async ({
			page,
			hudson,
			sockets,
		}) => {
			const room = new RaceRoom(hudson, sockets, mine());
			hudson.patch("/race/:id", fail(403, "Only the host can change this"));
			await page.goto(room.url);
			await page
				.getByRole("region", { name: "Race setup" })
				.getByRole("radio", { name: "50 words" })
				.click();
			await expect(page.getByText("Could not update the race")).toBeVisible();
		});

		test("cancelling ends the race for everyone", async ({
			page,
			hudson,
			sockets,
		}) => {
			const room = new RaceRoom(hudson, sockets, mine());
			await page.goto(room.url);
			await page.getByRole("button", { name: "Cancel race" }).click();
			expect(hudson.calls("DELETE", "/race/:id")).toHaveLength(1);
			await expect(
				page.getByText("The host cancelled this race."),
			).toBeVisible();
			await expect(status(page)).toHaveText("Cancelled");
		});

		test("?invite=1 opens on the invite panel and sends invites", async ({
			page,
			hudson,
			sockets,
		}) => {
			const room = new RaceRoom(hudson, sockets, mine());
			hudson.get("/user/invite-search", {
				friends: [GRACE_RACER, LINUS_RACER],
				exact: null,
			});
			await page.goto(`${room.url}?invite=1`);
			const invite = page.getByRole("region", { name: "Invite" });
			await expect(invite.getByLabel("Find players to invite")).toBeFocused();
			await invite
				.getByRole("list", { name: "Players you can invite" })
				.getByRole("button", { name: /Grace Hopper/ })
				.click();
			await invite.getByRole("button", { name: "Send invite" }).click();
			await expect(page.getByText("Invited @grace_hopper")).toBeVisible();
			expect(hudson.calls("POST", "/race/:id/invite")[0].body).toEqual({
				userIds: [GRACE.id],
			});
			await expect(
				page.getByRole("list", { name: "Lobby steps" }),
			).toContainText("1 invited");
		});
	});

	test.describe("racing", () => {
		test.use({ account: "member" });

		const onGrid = () => ({
			participants: [participant(GRACE_RACER), participant(ME)],
		});

		test("the text locks until the start, then streams your progress", async ({
			page,
			hudson,
			sockets,
		}) => {
			const room = new RaceRoom(hudson, sockets, onGrid());
			await page.goto(room.url);
			await expect(grid(page)).toContainText("2 racers");
			room.countdown(60_000);
			const input = page
				.getByRole("dialog", { name: "Racing: Copper Grand Prix" })
				.getByLabel("Typing race input");
			await input.focus();
			// Keys before GO don't count.
			await page.keyboard.type("keep", { delay: 5 });

			room.go();
			await expect(status(page)).toHaveText("Racing");
			await typeRace(page, "keep your ");
			await expect
				.poll(() => room.socket.sent("race:progress").at(-1)?.position)
				.toBe(10);
			expect(room.socket.sent("race:progress").at(-1)?.raceId).toBe(RACE_ID);
		});

		test("other racers move on the track", async ({
			page,
			hudson,
			sockets,
		}) => {
			const room = new RaceRoom(hudson, sockets, onGrid());
			await page.goto(room.url);
			room.go();
			const cockpit = page.getByRole("dialog", {
				name: "Racing: Copper Grand Prix",
			});
			await expect(cockpit).toBeVisible();
			const half = Math.floor(RACE_TEXT.length / 2);
			room.progress({ userId: GRACE.id, position: half, wpm: 88 });
			await expect(
				cockpit.getByRole("progressbar", { name: "Grace Hopper progress" }),
			).toHaveAttribute(
				"aria-valuenow",
				String(Math.round((half / RACE_TEXT.length) * 100)),
			);
		});

		test("finishing submits what you typed and shows your place", async ({
			page,
			hudson,
			sockets,
		}) => {
			const room = new RaceRoom(hudson, sockets, onGrid());
			await page.goto(room.url);
			room.go();
			await typeRace(page);
			const sent = await room.socket.received("race:finish");
			expect(sent).toMatchObject({
				raceId: RACE_ID,
				typedText: RACE_TEXT,
				mistakes: 0,
			});
			expect(sent.elapsedMs).toBeGreaterThan(0);
			await expect(page.getByTestId("finish-banner")).toContainText(
				"You finished 1st! of 2",
			);
			await expect(page.getByTestId("finish-banner")).toContainText(
				"the winner is decided when everyone is in",
			);
		});

		test("mistakes are counted in the submission", async ({
			page,
			hudson,
			sockets,
		}) => {
			const room = new RaceRoom(hudson, sockets, onGrid());
			await page.goto(room.url);
			room.go();
			await typeRace(page, `x${RACE_TEXT.slice(1)}`);
			expect((await room.socket.received("race:finish")).mistakes).toBe(1);
		});

		test("a rejected finish is reported", async ({ page, hudson, sockets }) => {
			const room = new RaceRoom(hudson, sockets, onGrid());
			room.socket.answer("race:finish", {
				ok: false,
				error: "Finish time is not plausible",
			});
			await page.goto(room.url);
			room.go();
			await typeRace(page);
			await expect(
				page.getByText("Your finish was not accepted"),
			).toBeVisible();
			await expect(
				page.getByText("Finish time is not plausible"),
			).toBeVisible();
		});

		test("you can leave full screen and come back", async ({
			page,
			hudson,
			sockets,
		}) => {
			const room = new RaceRoom(hudson, sockets, onGrid());
			await page.goto(room.url);
			room.go();
			const cockpit = page.getByRole("dialog", { name: /^Racing:/ });
			await cockpit.getByRole("button", { name: "Exit full screen" }).click();
			await expect(cockpit).toHaveCount(0);
			await expect(
				page.getByRole("region", { name: "Race text" }),
			).toBeVisible();
			await page.getByRole("button", { name: "Full screen" }).click();
			await expect(cockpit).toBeVisible();
		});

		test("a dropped connection is shown while it reconnects", async ({
			page,
			hudson,
			sockets,
		}) => {
			const room = new RaceRoom(hudson, sockets, onGrid());
			await page.goto(room.url);
			await expect(grid(page)).toContainText("2 racers");
			room.socket.kick();
			await expect(
				page.getByText("Connection lost — reconnecting..."),
			).toBeVisible();
		});

		test("a watcher sees the race without a text to type", async ({
			page,
			hudson,
			sockets,
		}) => {
			const room = new RaceRoom(hudson, sockets, {
				participants: [participant(GRACE_RACER), participant(LINUS_RACER)],
			});
			await page.goto(room.url);
			room.go(30_000);
			await expect(page.getByText(/You're watching this race/)).toBeVisible();
			await expect(page.getByLabel("Typing race input")).toHaveCount(0);
			await expect(page.getByTestId(`lane-${LINUS.displayName}`)).toBeVisible();
		});
	});

	test.describe("after the race", () => {
		test.use({ account: "member" });

		const results = () => [
			result(GRACE_RACER, 1, { wpm: 104, accuracy: 99 }),
			result(ME, 2, { wpm: 92, accuracy: 96.5 }),
		];

		test("shows the winner, your result and the full table", async ({
			page,
			hudson,
			sockets,
		}) => {
			const room = new RaceRoom(hudson, sockets, {
				participants: [participant(GRACE_RACER), participant(ME)],
			});
			await page.goto(room.url);
			room.finishRace(results());
			await expect(status(page)).toHaveText("Race over");
			await expect(page.getByTestId("winner")).toHaveText(/Grace Hopper wins/);
			const placement = page.getByTestId("my-placement");
			await expect(placement).toContainText("2nd of 2");
			await expect(placement).toContainText(/wpm\s*92/);
			await expect(placement).toContainText(/accuracy\s*96\.5%/);
			const rows = page
				.getByRole("table", { name: "Race results" })
				.locator("tbody tr");
			await expect(rows).toHaveCount(2);
			await expect(rows.nth(0)).toContainText("Grace Hopper");
			await expect(rows.nth(1)).toContainText("Ada Lovelace");
			await expect(rows.nth(1)).toContainText("you");
			await expect(
				page.getByRole("list", { name: "Podium" }).getByRole("listitem"),
			).not.toHaveCount(0);
		});

		test("shows how the race moved each rating", async ({
			page,
			hudson,
			sockets,
		}) => {
			const room = new RaceRoom(hudson, sockets, {
				participants: [participant(GRACE_RACER), participant(ME)],
			});
			await page.goto(room.url);
			room.finishRace([
				result(GRACE_RACER, 1, { rating: 1418, ratingChange: 16 }),
				result(ME, 2, { rating: 1168, ratingChange: -16 }),
			]);
			await expect(page.getByTestId("my-rating")).toContainText("Rating 1168");
			await expect(page.getByTestId("my-rating")).toContainText("−16");
			const rows = page
				.getByRole("table", { name: "Race results" })
				.locator("tbody tr");
			await expect(rows.nth(0)).toContainText("1418");
			await expect(rows.nth(0)).toContainText("+16");
		});

		test("an unrated race (guests) shows no rating", async ({
			page,
			hudson,
			sockets,
		}) => {
			const room = new RaceRoom(hudson, sockets, {
				participants: [participant(GRACE_RACER), participant(ME)],
			});
			await page.goto(room.url);
			room.finishRace(results());
			await expect(page.getByTestId("my-placement")).toBeVisible();
			await expect(page.getByTestId("my-rating")).toHaveCount(0);
			await expect(
				page.getByRole("columnheader", { name: "Rating" }),
			).toHaveCount(0);
		});

		test("a racer waits for the host's rematch, then can join it", async ({
			page,
			hudson,
			sockets,
		}) => {
			const room = new RaceRoom(hudson, sockets, {
				participants: [participant(GRACE_RACER), participant(ME)],
			});
			await page.goto(room.url);
			room.finishRace(results());
			await expect(
				page.getByText(/Waiting for the host to start a rematch/),
			).toBeVisible();
			await expect(page.getByRole("button", { name: "Rematch" })).toHaveCount(
				0,
			);
			room.update({ rematchId: REMATCH_ID });
			await expect(
				page.getByRole("link", { name: "Join the rematch" }),
			).toHaveAttribute("href", `/typing/race/${REMATCH_ID}`);
		});

		test("the host starts a rematch and moves to it", async ({
			page,
			hudson,
			sockets,
		}) => {
			const room = new RaceRoom(hudson, sockets, {
				host: ME,
				participants: [participant(ME), participant(GRACE_RACER)],
			});
			await page.goto(room.url);
			room.finishRace([result(ME, 1), result(GRACE_RACER, 2)]);
			await expect(page.getByTestId("winner")).toHaveText(/You won!/);
			await page.getByRole("button", { name: "Rematch" }).click();
			await expect(page).toHaveURL(`/typing/race/${REMATCH_ID}`);
		});

		test("a failed rematch is reported", async ({ page, hudson, sockets }) => {
			const room = new RaceRoom(hudson, sockets, {
				host: ME,
				participants: [participant(ME), participant(GRACE_RACER)],
			});
			hudson.post("/race/:id/rematch", fail(409, "Rematch already started"));
			await page.goto(room.url);
			room.finishRace([result(ME, 1), result(GRACE_RACER, 2)]);
			await page.getByRole("button", { name: "Rematch" }).click();
			await expect(page.getByText("Could not start a rematch")).toBeVisible();
			await expect(page.getByRole("button", { name: "Rematch" })).toBeEnabled();
			await expect(page).toHaveURL(room.url);
		});

		test("someone who only watched is told so", async ({
			page,
			hudson,
			sockets,
		}) => {
			const room = new RaceRoom(hudson, sockets, {
				status: "FINISHED",
				participants: [participant(GRACE_RACER), participant(LINUS_RACER)],
				results: [result(GRACE_RACER, 1), result(LINUS_RACER, 2)],
			});
			await page.goto(room.url);
			await expect(page.getByText("You watched this race.")).toBeVisible();
		});
	});

	test.describe("as a guest", () => {
		test.use({ account: "guest" });

		test("after racing, is offered an account to keep results", async ({
			page,
			hudson,
			sockets,
		}) => {
			const room = new RaceRoom(hudson, sockets, {
				status: "FINISHED",
				participants: [participant(GRACE_RACER), participant(ME)],
				results: [result(GRACE_RACER, 1), result(ME, 2)],
			});
			await page.goto(room.url);
			const keep = page.getByRole("region", { name: "Keep your results" });
			await expect(keep).toContainText("You raced as a guest.");
			await expect(
				keep.getByRole("link", { name: "Create account" }),
			).toHaveAttribute("href", `/signup?callbackURL=/typing/race/${RACE_ID}`);
		});
	});

	test.describe("chat", () => {
		test.use({ account: "member" });

		test("shows history and new messages, and sends yours", async ({
			page,
			hudson,
			sockets,
		}) => {
			const room = new RaceRoom(hudson, sockets, {
				participants: [participant(GRACE_RACER), participant(ME)],
			});
			room.messages.push({
				id: "m0000000-0000-4000-8000-000000000000",
				content: "welcome!",
				senderId: GRACE.id,
				displayName: GRACE.displayName,
				createdAt: new Date().toISOString(),
			});
			await page.goto(room.url);
			await expect(page.getByText("welcome!")).toBeVisible();
			room.say("ready when you are");
			await expect(page.getByText("ready when you are")).toBeVisible();

			await chat(page).fill("good luck!");
			await page.getByRole("button", { name: "Send message" }).click();
			expect(await room.socket.received("race:message")).toEqual({
				raceId: RACE_ID,
				content: "good luck!",
			});
			await expect(page.getByText("good luck!")).toBeVisible();
			await expect(chat(page)).toHaveValue("");
		});

		test("a refused message is reported", async ({ page, hudson, sockets }) => {
			const room = new RaceRoom(hudson, sockets, {
				participants: [participant(GRACE_RACER), participant(ME)],
			});
			room.socket.answer("race:message", {
				ok: false,
				error: "Slow down",
			});
			await page.goto(room.url);
			await chat(page).fill("spam");
			await page.getByRole("button", { name: "Send message" }).click();
			await expect(page.getByText("Message not sent")).toBeVisible();
			await expect(page.getByText("Slow down")).toBeVisible();
		});
	});

	test.describe("accessibility", () => {
		test.use({ account: "member" });

		test("the lobby has no violations", async ({
			page,
			hudson,
			sockets,
			a11y,
		}) => {
			const room = new RaceRoom(hudson, sockets, {
				participants: [participant(GRACE_RACER), participant(ME)],
			});
			await page.goto(room.url);
			await expect(grid(page)).toContainText("2 racers");
			await a11y.check();
		});

		test("the results have no violations", async ({
			page,
			hudson,
			sockets,
			a11y,
		}) => {
			const room = new RaceRoom(hudson, sockets, {
				status: "FINISHED",
				participants: [participant(GRACE_RACER), participant(ME)],
				results: [result(GRACE_RACER, 1), result(ME, 2)],
			});
			await page.goto(room.url);
			await expect(page.getByTestId("winner")).toBeVisible();
			await a11y.check();
		});
	});
});

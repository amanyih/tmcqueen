import { type Browser, expect, type Page, test } from "@playwright/test";
import { originHeaders, requireHudson } from "./env";

requireHudson();

// Requires tmcqueen + hudson dev servers (default race timing: 5s countdown,
// 350 WPM plausibility cap — so typing below is deliberately human-paced).
test.describe.configure({ timeout: 120_000 });

async function signedInPage(browser: Browser, name: string) {
	const context = await browser.newContext();
	const page = await context.newPage();
	const email = `e2e-race-${name.toLowerCase()}-${crypto.randomUUID()}@example.test`;
	const res = await page.request.post("/api/auth/sign-up/email", {
		data: { email, password: "password123", name },
		headers: originHeaders,
	});
	expect(res.ok(), await res.text()).toBe(true);
	return page;
}

async function raceText(page: Page) {
	const words = await page.locator("[data-word]").allTextContents();
	return words.join("").replace(/ /g, " ");
}

async function typeRace(page: Page, text: string) {
	await page.getByLabel("Typing race input").focus();
	// ~250 WPM: fast, but under the server's plausibility cap.
	await page.keyboard.type(text, { delay: 45 });
}

test("two players race in real time", async ({ browser }) => {
	const host = await signedInPage(browser, "Hosty");
	const guest = await signedInPage(browser, "Guesty");
	const raceName = `E2E Grand Prix ${crypto.randomUUID().slice(0, 8)}`;

	// Host creates a race.
	await host.goto("/typing/race");
	await host.getByRole("button", { name: "Create a race" }).first().click();
	// Generous: on a dev server the lobby page may compile on first visit.
	await expect(host).toHaveURL(/\/typing\/race\/[0-9a-f-]{36}$/, {
		timeout: 20_000,
	});
	// The lobby comes pre-named; the host renames it in place.
	await expect(host.getByLabel("Race name")).not.toHaveValue("");
	await host.getByLabel("Race name").fill(raceName);
	await host.getByLabel("Race name").press("Enter");
	await expect(host.getByRole("heading", { name: raceName })).toBeVisible();
	const raceUrl = host.url();
	await expect(
		host.getByRole("heading", { name: /Starting grid\s*1 racers?$/ }),
	).toBeVisible();
	await expect(host.getByRole("button", { name: "Start race" })).toBeDisabled();
	// Settings changes reach everyone.
	await host.getByRole("radio", { name: "50 words" }).click();
	await host.getByRole("radio", { name: "25 words" }).click();
	await expect(host.getByRole("radio", { name: "25 words" })).toHaveAttribute(
		"data-state",
		"on",
	);

	// Guest finds it in the arena and joins; the host sees them arrive live.
	await guest.goto("/typing/race");
	await guest.getByRole("link", { name: new RegExp(raceName) }).click();
	await expect(guest).toHaveURL(raceUrl);
	// Opening a lobby never joins it: the guest is asked first.
	await expect(
		guest.getByRole("heading", { name: `Join ${raceName}?` }),
	).toBeVisible();
	await expect(
		host.getByRole("heading", { name: /Starting grid\s*1 racers?$/ }),
	).toBeVisible();
	await guest.getByRole("button", { name: "Join race" }).click();
	await expect(
		guest.getByRole("heading", { name: /Starting grid\s*2 racers?$/ }),
	).toBeVisible();
	await expect(
		host.getByRole("heading", { name: /Starting grid\s*2 racers?$/ }),
	).toBeVisible();
	await expect(guest.getByRole("button", { name: "Start race" })).toHaveCount(
		0,
	);

	// Chat is live in both directions.
	await guest.getByLabel("Chat message").fill("good luck!");
	await guest.getByRole("button", { name: "Send message" }).click();
	// One message line: the sender's name, then what they said.
	await expect(
		host.locator("p", { hasText: "good luck!" }).first(),
	).toContainText("Guesty");

	// Start: both see the countdown, then the race opens.
	await host.getByRole("button", { name: "Start race" }).click();
	await expect(guest.getByTestId("countdown")).toBeVisible();
	await expect(host.getByTestId("race-status")).toHaveText("Racing", {
		timeout: 10_000,
	});
	await expect(guest.getByTestId("race-status")).toHaveText("Racing");

	// Racing takes over the whole screen, above the navbar.
	const cockpit = host.getByRole("dialog", { name: `Racing: ${raceName}` });
	await expect(cockpit).toBeVisible();
	const viewport = host.viewportSize();
	const box = await cockpit.boundingBox();
	expect(box?.width).toBe(viewport?.width);
	expect(box?.height).toBe(viewport?.height);
	expect(
		await host.evaluate(
			() =>
				!!document
					.elementFromPoint(8, 8)
					?.closest('[role="dialog"][aria-label^="Racing:"]'),
		),
	).toBe(true);
	// It uses the site's theme (no forced dark scene), with the practice
	// strip under the text and chat in the side rail.
	await expect(cockpit).not.toHaveClass(/\bdark\b/);
	await expect(
		cockpit.getByRole("progressbar", { name: "Your progress" }),
	).toBeVisible();
	await expect(cockpit.getByLabel("Chat message")).toBeVisible();
	// The guest leaves full screen and races in the page instead.
	await guest.getByRole("button", { name: "Exit full screen" }).click();
	await expect(guest.getByRole("dialog", { name: /^Racing:/ })).toHaveCount(0);
	await expect(
		guest.getByRole("button", { name: "Full screen" }),
	).toBeVisible();

	const text = await raceText(host);
	expect(text.split(" ")).toHaveLength(25);
	expect(await raceText(guest)).toBe(text);

	// Host types first: the guest watches the host's lane move.
	const hostTyping = typeRace(host, text);
	await expect
		.poll(async () =>
			Number(
				await guest
					.getByRole("progressbar", { name: "Hosty progress" })
					.getAttribute("aria-valuenow"),
			),
		)
		.toBeGreaterThan(10);
	await hostTyping;
	// Crossing the line leaves full screen for the results.
	await expect(cockpit).toHaveCount(0);
	await expect(host.getByTestId("finish-banner")).toContainText(
		"You finished 1st!",
	);
	await expect(host.getByText(/when everyone is in/)).toBeVisible();
	// The guest sees the host has crossed the line while still racing.
	await expect(guest.getByTestId("lane-Hosty")).toContainText("1st");

	// Guest leaves one mistake behind; it costs accuracy and score.
	await typeRace(guest, `#${text.slice(1)}`);

	for (const page of [host, guest]) {
		await expect(page.getByTestId("race-status")).toHaveText("Race over");
		const rows = page
			.getByRole("table", { name: "Race results" })
			.locator("tbody tr");
		await expect(rows).toHaveCount(2);
		await expect(rows.nth(0)).toContainText("Hosty");
		await expect(rows.nth(0)).toContainText("100%");
		await expect(rows.nth(1)).toContainText("Guesty");
		await expect(rows.nth(1)).toContainText(/9\d\.\d%/);
	}

	// How the winner was decided is shown, with each racer's numbers.
	await expect(
		host.getByRole("region", { name: "How the winner is decided" }),
	).toContainText("score = net wpm × accuracy²");
	await expect(host.getByRole("list", { name: "Awards" })).toContainText(
		"Accuracy king",
	);

	// A past race says so; its link is shared as a result, not copied as an invite.
	await expect(host.getByTestId("race-over")).toContainText(
		"This race is over.",
	);
	await expect(host.getByRole("button", { name: "Copy link" })).toHaveCount(0);
	await host.getByRole("button", { name: "Share result" }).click();
	const share = host.getByRole("dialog", { name: "Share your result" });
	await expect(
		share.getByRole("img", { name: "Your share card" }),
	).toBeVisible();
	// Straight after the finish, the card is the results card (fresh data,
	// cacheable for a day), not the lobby's invite.
	const src =
		(await share
			.getByRole("img", { name: "Your share card" })
			.getAttribute("src")) ?? "";
	expect(src).toContain("s=finished");
	const card = await host.request.get(src);
	expect(card.headers()["cache-control"]).toContain("max-age=86400");
	await host.keyboard.press("Escape");

	// The result is announced: the winner knows, and so does everyone else.
	await expect(host.getByTestId("winner")).toHaveText(/You won!/);
	await expect(host.getByTestId("my-placement")).toContainText("1st of 2");
	await expect(guest.getByTestId("winner")).toHaveText(/Hosty wins/);
	await expect(guest.getByTestId("my-placement")).toContainText("2nd of 2");

	// Rematch: only the host can start it; the guest waits, then follows.
	await expect(guest.getByRole("button", { name: "Rematch" })).toHaveCount(0);
	await expect(
		guest.getByText(/Waiting for the host to start a rematch/),
	).toBeVisible();
	await host.getByRole("button", { name: "Rematch" }).click();
	await expect(host).not.toHaveURL(raceUrl);
	await expect(host).toHaveURL(/\/typing\/race\/[0-9a-f-]{36}$/);
	const rematchUrl = host.url();
	await guest.getByRole("link", { name: "Join the rematch" }).click();
	await expect(guest).toHaveURL(rematchUrl);
	await guest.getByRole("button", { name: "Join race" }).click();
	await expect(
		host.getByRole("heading", { name: /Starting grid\s*2 racers?$/ }),
	).toBeVisible();
	await expect(
		guest.getByRole("heading", { name: /Starting grid\s*2 racers?$/ }),
	).toBeVisible();

	// Anyone can spin up a fresh lobby from a finished race to challenge someone new.
	await guest.goto(raceUrl);
	await guest.getByRole("button", { name: "Challenge someone" }).click();
	await expect(guest).toHaveURL(/\/typing\/race\/[0-9a-f-]{36}\?invite=1$/);
	await expect(guest).not.toHaveURL(new RegExp(raceUrl));

	// The win shows on the races page: latest winners and your racing.
	await host.goto("/typing/race");
	await expect(
		host
			.getByRole("region", { name: "Latest winners" })
			.getByRole("link", { name: new RegExp(raceName) }),
	).toContainText("Hosty");
	const mine = host.getByRole("region", { name: "Your racing" });
	await expect(mine).toContainText(raceName);
	await expect(
		mine.getByRole("link", { name: new RegExp(raceName) }),
	).toContainText("1/2");
});

test("no account needed: guests join from a link and rename themselves", async ({
	browser,
}) => {
	const host = await signedInPage(browser, "Lister");
	const raceName = `Open Lobby ${crypto.randomUUID().slice(0, 8)}`;
	await host.goto("/typing/race");
	await host.getByRole("button", { name: "Create a race" }).first().click();
	await expect(host).toHaveURL(/\/typing\/race\/[0-9a-f-]{36}$/);
	await host.getByLabel("Race name").fill(raceName);
	await host.getByLabel("Race name").press("Enter");
	await expect(host.getByRole("heading", { name: raceName })).toBeVisible();

	// A visitor with no account opens the race and joins as a guest.
	const guest = await (await browser.newContext()).newPage();
	await guest.goto("/typing/race");
	await expect(
		guest.getByRole("region", { name: "Race friends" }),
	).toContainText("No account needed");
	await guest.getByRole("link", { name: new RegExp(raceName) }).click();
	await expect(guest).toHaveURL(host.url());
	await guest.getByRole("button", { name: "Join race" }).click();
	await expect(
		host.getByRole("heading", { name: /Starting grid\s*2 racers?$/ }),
	).toBeVisible();
	const seat = guest.getByRole("listitem").filter({ hasText: "you" });
	await expect(seat).toContainText(/Guest \d{4}/);
	await expect(seat).toContainText("guest");

	// Guests pick their own name; everyone sees it.
	await seat.getByRole("button", { name: /change your name/ }).click();
	await guest.getByLabel("Your name").fill("Speedy");
	await guest.getByLabel("Your name").press("Enter");
	await expect(host.getByText("Speedy")).toBeVisible();
	// Still signed out everywhere else.
	await expect(
		guest.getByRole("link", { name: "Sign in" }).first(),
	).toBeVisible();
});

test("guests can create a race without an account", async ({ browser }) => {
	const page = await (await browser.newContext()).newPage();
	await page.goto("/typing/race");
	await page.getByRole("button", { name: "Invite friends" }).click();
	await expect(page).toHaveURL(/\/typing\/race\/[0-9a-f-]{36}\?invite=1$/);
	await expect(
		page.getByRole("button", { name: "Copy invite link" }),
	).toBeVisible();
	await expect(page.getByRole("list", { name: "Lobby steps" })).toContainText(
		"1 racer in",
	);
});

test("a guest who signs up keeps the race they started", async ({
	browser,
}) => {
	const page = await (await browser.newContext()).newPage();
	await page.goto("/typing/race");
	await page.getByRole("button", { name: "Create a race" }).first().click();
	await expect(page).toHaveURL(/\/typing\/race\/[0-9a-f-]{36}$/);
	const raceUrl = page.url();
	const summary = page.getByRole("region", { name: "Race", exact: true });
	await expect(summary).toContainText(/Guest \d{4}/);

	// Sign up from the race; the race comes along to the new account.
	const name = `Kept ${crypto.randomUUID().slice(0, 6)}`;
	await page.goto(
		`/signup?callbackURL=${encodeURIComponent(new URL(raceUrl).pathname)}`,
	);
	await page.getByLabel("Name").fill(name);
	await page
		.getByLabel("Email")
		.fill(`e2e-claim-${crypto.randomUUID()}@example.test`);
	await page.getByLabel("Password").fill("password123");
	await page.getByRole("button", { name: "Sign up" }).click();
	await expect(page).toHaveURL(raceUrl, { timeout: 25_000 });
	await expect(
		page.getByRole("button", { name: "Account menu" }),
	).toBeVisible();
	await expect(summary).toContainText(name);
	await expect(summary).not.toContainText(/Guest \d{4}/);
});

test("racers choose their avatar in the lobby", async ({ browser }) => {
	const host = await signedInPage(browser, "Carpicker");
	await host.goto("/typing/race");
	await host.getByRole("button", { name: "Create a race" }).first().click();
	await expect(host).toHaveURL(/\/typing\/race\/[0-9a-f-]{36}$/);
	const seat = host.getByRole("listitem").filter({ hasText: "you" });
	// No car yet; picking the race-car avatar puts one on the seat.
	const cars = seat.locator("svg.lucide-car-front");
	await expect(cars).toHaveCount(0);
	await seat.getByRole("button", { name: "Choose your avatar" }).click();
	await host.getByRole("button", { name: "Race car avatar" }).click();
	// The lobby refreshes with the new car (pushed by the server).
	await expect(cars).toHaveCount(1);
	await host.reload();
	await expect(cars).toHaveCount(1);
});

test("search and filter races; templates set the rule", async ({ browser }) => {
	const host = await signedInPage(browser, "Finder");
	const raceName = `Needle ${crypto.randomUUID().slice(0, 8)}`;
	await host.goto("/typing/race");
	await host.getByRole("button", { name: "Create a race" }).first().click();
	await expect(host).toHaveURL(/\/typing\/race\/[0-9a-f-]{36}$/);
	// The setup lives in the lobby: pick the template there.
	await host
		.getByRole("group", { name: "Race template" })
		.getByRole("button", { name: /Photo Finish/ })
		.click();
	const summary = host.getByRole("region", { name: "Race", exact: true });
	await expect(summary).toContainText("Photo Finish");
	await expect(summary).toContainText("First past the post");
	await expect(summary).toContainText("30 words");
	await host.getByLabel("Race name").fill(raceName);
	await host.getByLabel("Race name").press("Enter");
	await expect(host.getByRole("heading", { name: raceName })).toBeVisible();
	// Changing a setting by hand makes the race custom.
	await host.getByRole("radio", { name: "Speed" }).click();
	await expect(summary).toContainText("Custom");
	await expect(summary).toContainText("Pure speed");

	const viewer = await signedInPage(browser, "Seeker");
	await viewer.goto("/typing/race");
	await viewer.getByLabel("Search races").fill(raceName);
	const rows = viewer
		.getByRole("region", { name: "Open lobbies" })
		.getByRole("listitem");
	await expect(rows).toHaveCount(1);
	await expect(rows.first()).toContainText(raceName);
	await expect(rows.first()).toContainText("Speed");
	// A rule filter that doesn't match hides it.
	await viewer
		.getByRole("group", { name: "Winner" })
		.getByRole("button", { name: "Precision" })
		.click();
	await expect(viewer.getByText("No lobbies match")).toBeVisible();
	await viewer
		.getByRole("group", { name: "Winner" })
		.getByRole("button", { name: "Precision" })
		.click();
	await viewer
		.getByRole("group", { name: "Winner" })
		.getByRole("button", { name: "Speed" })
		.click();
	await expect(rows).toHaveCount(1);
});

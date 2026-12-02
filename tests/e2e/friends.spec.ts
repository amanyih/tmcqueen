import { type Browser, expect, test } from "@playwright/test";
import { originHeaders, requireHudson } from "./env";

requireHudson();
test.describe.configure({ timeout: 90_000 });

async function signedInPage(browser: Browser, name: string) {
	const context = await browser.newContext();
	const page = await context.newPage();
	const res = await page.request.post("/api/auth/sign-up/email", {
		data: {
			email: `e2e-friends-${crypto.randomUUID()}@example.test`,
			password: "password123",
			name,
		},
		headers: originHeaders,
	});
	expect(res.ok(), await res.text()).toBe(true);
	return page;
}

test("usernames, friend requests and friends-only invites", async ({
	browser,
}) => {
	const tag = crypto.randomUUID().slice(0, 6);
	const alice = await signedInPage(browser, `Alice ${tag}`);
	const bob = await signedInPage(browser, `Bob ${tag}`);
	const aliceName = `ally_${tag}`;

	// Alice gets a generated username and changes it from her profile.
	await alice.goto("/profile");
	await expect(alice.getByText(/^@\w+$/)).toBeVisible();
	await alice.getByRole("button", { name: "Edit profile" }).click();
	await alice.getByLabel("Username", { exact: true }).fill("x");
	await expect(alice.getByText(/5–20 lowercase/)).toBeVisible();
	await alice.getByLabel("Username", { exact: true }).fill(aliceName);
	await expect(alice.getByText("Available")).toBeVisible();
	await alice.getByRole("button", { name: "Save" }).click();
	await expect(alice.getByText(`@${aliceName}`)).toBeVisible();

	// Bob can't discover Alice by a partial name when inviting...
	await bob.goto("/typing/race");
	await bob.getByRole("button", { name: "Create a race" }).first().click();
	const finder = bob.getByLabel("Find players to invite");
	await finder.fill(`ally_${tag.slice(0, 3)}`);
	await expect(
		bob.getByText("No friend matches, and no player has that exact username."),
	).toBeVisible();
	// ...but an exact username finds her.
	await finder.fill(`@${aliceName}`);
	await expect(
		bob.getByRole("button", { name: new RegExp(`@${aliceName}.*exact match`) }),
	).toBeVisible();

	// Bob sends a friend request from her public profile.
	await bob.goto(`/u/${aliceName}`);
	await bob.getByRole("button", { name: "Add friend" }).click();
	await expect(
		bob.getByRole("button", { name: "Cancel request" }),
	).toBeVisible();

	// Alice is notified and accepts right from the notification.
	await alice.goto("/profile");
	await alice
		.getByRole("button", { name: /Notifications \(\d+ unread\)/ })
		.click();
	const panel = alice.getByRole("dialog", { name: "Notifications" });
	// Each kind of notification has its own icon and label.
	await expect(panel.locator('[data-kind="friend_request"]')).toBeVisible();
	await expect(panel).toContainText("Friends ·");
	await panel.getByRole("button", { name: "Accept" }).click();
	await alice.getByRole("tab", { name: "Friends" }).click();
	await expect(alice.getByText(/Friends · 1/)).toBeVisible();

	// Now Alice shows up as a friend in Bob's invite list without searching.
	// "Invite friends" opens a new lobby straight on the invite panel.
	await bob.goto("/typing/race");
	await bob.getByRole("button", { name: "Invite friends" }).click();
	await expect(bob).toHaveURL(/\/typing\/race\/[0-9a-f-]{36}\?invite=1$/);
	await expect(bob.getByLabel("Find players to invite")).toBeFocused();
	await expect(
		bob.getByRole("button", { name: new RegExp(`@${aliceName}.*friend`) }),
	).toBeVisible();
});

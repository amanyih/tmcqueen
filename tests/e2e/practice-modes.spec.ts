import { expect, type Page, test } from "@playwright/test";
import { HUDSON_URL, originHeaders, requireHudson } from "./env";

const input = (page: Page) => page.getByLabel("Typing practice input");
const results = (page: Page) =>
	page.getByRole("region", { name: "Test results" });

/** Words on screen (spacers dropped). */
async function shownWords(page: Page) {
	return (await page.locator("[data-word]").allTextContents())
		.map((w) => w.replace(/\s/g, ""))
		.filter(Boolean);
}

async function displayedText(page: Page) {
	const words = await page.locator("[data-word]").allTextContents();
	return words.join("").replace(/ /g, " ");
}

/** A guest whose history says "z" and "v" are much weaker than other keys. */
async function seedWeakKeys(page: Page) {
	await page.addInitScript(() => {
		const keyStats: Record<string, number[]> = {};
		for (const l of "abcdefghijklmnopqrstuvwxyz") {
			keyStats[l] =
				l === "z" || l === "v" ? [200, 40, 64000, 200] : [200, 3, 32000, 200];
		}
		localStorage.setItem(
			"keys-weakness-english",
			JSON.stringify({ keyStats, bigramStats: {} }),
		);
	});
}

test.describe("practice modes", () => {
	test("the plain typing test is the default and listed first", async ({
		page,
	}) => {
		await page.goto("/typing/practice");
		const modes = page
			.getByRole("navigation", { name: "Practice modes" })
			.getByRole("button");
		await expect(modes.first()).toHaveText(/Typing test/);
		await expect(modes.first()).toHaveAttribute("aria-current", "page");
		await expect(modes.nth(1)).toHaveText(/Daily/);
		await expect(modes.nth(2)).toHaveText(/Adaptive/);
		await modes.nth(2).click();
		await expect(page).toHaveURL(/kind=adaptive/);
		await modes.first().click();
		await expect(page).not.toHaveURL(/kind=/);
	});

	test("adaptive practice leans toward weak keys", async ({ page }) => {
		await seedWeakKeys(page);
		await page.goto("/typing/practice?kind=adaptive");
		const coach = page.getByRole("region", { name: "This round" });
		await expect(coach.locator("kbd", { hasText: /^z$/ })).toBeVisible();
		await expect(coach.locator("kbd", { hasText: /^v$/ })).toBeVisible();
		const words = await shownWords(page);
		const share =
			words.filter((w) => /[zv]/.test(w)).length / Math.max(1, words.length);
		// Plain common words contain z or v roughly one time in ten.
		expect(share).toBeGreaterThan(0.25);
		// Focus letters are underlined in the text.
		await expect(page.locator("[data-targets]")).toHaveCount(1);
	});

	test("the mode rail switches to drills, and row drills use the row", async ({
		page,
	}) => {
		await page.goto("/typing/practice");
		await page
			.getByRole("navigation", { name: "Practice modes" })
			.getByRole("button", { name: /Drills/ })
			.click();
		await expect(page).toHaveURL(/kind=drill/);
		await page.getByRole("button", { name: /Home row/ }).click();
		await expect(page).toHaveURL(/drill=home/);
		await expect(
			page.getByRole("button", { name: "Drill", exact: true }),
		).toHaveText(/home row/);
		await expect
			.poll(async () =>
				(await shownWords(page)).every((w) => /^[asdfghjkl]+$/.test(w)),
			)
			.toBe(true);
		expect(await shownWords(page)).toHaveLength(30);

		// Picking keys drills exactly those.
		await page.getByRole("button", { name: /Pick keys/ }).click();
		await page.getByLabel("Keys to drill").fill("xq");
		await page.getByLabel("Keys to drill").press("Enter");
		await expect(page).toHaveURL(/keys=xq/);
		await expect
			.poll(async () => (await shownWords(page)).every((w) => /[xq]/.test(w)))
			.toBe(true);
	});

	test("a lesson unlocks the next letter once the letters are comfortable", async ({
		page,
	}) => {
		// Six letters already comfortable: a clean lesson unlocks the seventh.
		await page.addInitScript(() => {
			if (localStorage.getItem("keys-lesson-english")) return;
			const keys: Record<string, number[]> = {};
			for (const l of "eaitsr") keys[l] = [60, 1, 100];
			localStorage.setItem(
				"keys-lesson-english",
				JSON.stringify({ unlocked: 6, keys }),
			);
		});
		await page.goto("/typing/practice?kind=lesson");
		const lesson = page.getByRole("region", { name: "Lesson" });
		await expect(lesson.getByText(/6\s+letters unlocked/)).toBeVisible();
		const words = await shownWords(page);
		expect(words).toHaveLength(25);
		const letters = new Set(words.join(""));
		expect(letters.size).toBeLessThanOrEqual(6);

		await input(page).focus();
		await page.keyboard.type(await displayedText(page), { delay: 20 });
		await expect(results(page)).toBeVisible();
		await expect(page.getByText(/New letter unlocked/)).toBeVisible();
		await page.keyboard.press("Escape");
		await expect(lesson.getByText(/7\s+letters unlocked/)).toBeVisible();
	});

	test("real text shows a passage and its book", async ({ page }) => {
		await page.goto("/typing/practice?kind=text&passage=short");
		const passage = page.getByRole("region", { name: "Passage" });
		await expect(passage).toBeVisible();
		await expect(passage.getByText(/Austen|Doyle|Shelley/)).toBeVisible();
		const words = await shownWords(page);
		expect(words.length).toBeGreaterThanOrEqual(12);
		expect(words.length).toBeLessThanOrEqual(30);
		expect(words.join(" ")).toMatch(/[A-Z]/);
		// Length and punctuation switches only apply to word tests.
		await expect(page.getByRole("button", { name: "Numbers" })).toBeHidden();
	});
});

test.describe("practice modes with hudson", () => {
	requireHudson();

	test("drills are saved but don't set personal bests", async ({ page }) => {
		test.setTimeout(80_000);
		const email = `e2e-modes-${Date.now()}@example.test`;
		await page.request.post("/api/auth/sign-up/email", {
			data: { email, password: "password123", name: "Driller" },
			headers: originHeaders,
		});
		await page.goto("/typing/practice?kind=drill&drill=home");
		await expect(
			page.getByRole("button", { name: "Account menu" }),
		).toBeVisible();
		await expect(page.locator("[data-word]").first()).not.toBeEmpty();
		await input(page).focus();
		await page.keyboard.type(await displayedText(page), { delay: 40 });
		await expect(
			results(page).getByText("Saved to your profile."),
		).toBeVisible();
		// No personal-best chip for a drill.
		await expect(
			results(page).getByText(/personal best|First result/),
		).toHaveCount(0);

		const { token } = await (await page.request.get("/api/auth/token")).json();
		const headers = { Authorization: `Bearer ${token}` };
		const saved = await (
			await page.request.get(`${HUDSON_URL}/result/me`, { headers })
		).json();
		expect(saved.data[0]).toMatchObject({
			kind: "drill",
			mode: "WORDS",
			submode: 30,
		});
		const bests = await (
			await page.request.get(`${HUDSON_URL}/result/me/bests`, { headers })
		).json();
		expect(bests.data).toEqual([]);
		// Today's card (shown again once you leave the report) counts it.
		await page.keyboard.press("Escape");
		await expect(
			page.getByRole("region", { name: "Today" }).getByText(/1 test\b/),
		).toBeVisible();
	});
});

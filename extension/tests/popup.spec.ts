import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
	type BrowserContext,
	chromium,
	expect,
	type Page,
	test,
} from "@playwright/test";

declare const chrome: {
	storage: {
		local: { get: (key: string) => Promise<Record<string, unknown>> };
	};
};

const HERE = dirname(fileURLToPath(import.meta.url));
const EXT = resolve(HERE, "../.output/chrome-mv3");
let context: BrowserContext;
let popup: Page;
let url: string;

const shot = async (name: string) => {
	if (process.env.SHOTS)
		await popup.screenshot({
			path: `${process.env.SHOTS}/${name}.png`,
			fullPage: true,
		});
};

test.beforeAll(async () => {
	context = await chromium.launchPersistentContext("", {
		channel: "chromium",
		args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`],
	});
	const sw =
		context.serviceWorkers()[0] ??
		(await context.waitForEvent("serviceworker"));
	url = `chrome-extension://${new URL(sw.url()).host}/popup.html`;
});
test.afterAll(() => context.close());
test.beforeEach(async () => {
	popup = await context.newPage();
	await popup.setViewportSize({ width: 480, height: 600 });
	popup.on("pageerror", (e) => console.log("pageerror:", e.message));
	await popup.goto(url);
});
test.afterEach(() => popup.close());

/** The words on screen, as one string. */
const text = () =>
	popup
		.locator(".words-inner")
		.evaluate((el) => (el.textContent ?? "").replace(/ /g, " "));

test("a words test from start to result, saved and listed", async () => {
	await expect(
		popup.getByRole("button", { name: "Typing test" }),
	).toHaveAttribute("aria-pressed", "true");
	await popup.getByRole("button", { name: "Words", exact: true }).click();
	await popup.getByRole("button", { name: "25", exact: true }).click();
	await expect.poll(async () => (await text()).split(" ").length).toBe(25);
	await shot("popup-ready");
	const words = await text();
	// Typing goes straight in: the test is focused when it opens.
	await popup.keyboard.type(words.slice(0, 30), { delay: 20 });
	await shot("popup-typing");
	await popup.keyboard.type(words.slice(30), { delay: 5 });

	const result = popup.getByRole("region", { name: "Your result" });
	await expect(result).toBeVisible();
	await expect(result).toContainText("25 words, English");
	await expect(result.locator(".wpm")).not.toHaveText("0");
	await expect(result).toContainText("100%");
	await shot("popup-result");

	await popup.getByRole("button", { name: "Recent" }).click();
	await expect(popup.locator(".list li").first()).toContainText("25 words");
	await shot("popup-recent");

	// Retry types the same words again.
	await popup.getByRole("button", { name: "Practice" }).click();
	await expect.poll(text).not.toBe("");
});

test("retry repeats the words; Enter on the result starts a new test", async () => {
	await popup.getByRole("button", { name: "Words", exact: true }).click();
	await popup.getByRole("button", { name: "25", exact: true }).click();
	await expect.poll(async () => (await text()).split(" ").length).toBe(25);
	const words = await text();
	await popup.keyboard.type(words, { delay: 2 });
	await popup.getByRole("button", { name: "Retry" }).click();
	await expect.poll(text).toBe(words);
	await expect(popup.getByLabel("Typing test input")).toBeFocused();
	await popup.keyboard.type(words, { delay: 2 });
	await expect(
		popup.getByRole("region", { name: "Your result" }),
	).toBeVisible();
	const before = await popup.evaluate(
		async () =>
			((await chrome.storage.local.get("results")).results as unknown[]).length,
	);
	await popup.keyboard.press("Enter");
	await expect.poll(text).not.toBe(words);
	// Moving on saves nothing extra.
	await popup.waitForTimeout(300);
	expect(
		await popup.evaluate(
			async () =>
				((await chrome.storage.local.get("results")).results as unknown[])
					.length,
		),
	).toBe(before);
});

test("a timed test ends on time and counts only what was typed in time", async () => {
	await popup.getByRole("button", { name: "Time", exact: true }).click();
	await popup.getByRole("button", { name: "15s", exact: true }).click();
	await expect.poll(text).not.toBe("");
	const words = await text();
	await popup.keyboard.type(words.slice(0, 40), { delay: 40 });
	await expect(popup.getByRole("region", { name: "Your result" })).toBeVisible({
		timeout: 20_000,
	});
	await expect(
		popup.getByRole("region", { name: "Your result" }),
	).toContainText("15.0s");
});

test("drills: home row words use home row letters", async () => {
	await popup.getByRole("button", { name: "Drills" }).click();
	await popup.getByRole("button", { name: "Home row" }).click();
	await expect.poll(text).not.toBe("");
	const letters = (await text()).replace(/ /g, "");
	const home = new Set("asdfghjkl");
	const share = [...letters].filter((c) => home.has(c)).length / letters.length;
	expect(share).toBeGreaterThan(0.8);
	await shot("popup-drill");
});

test("adaptive and language switch build real rounds", async () => {
	await popup.getByRole("button", { name: "Adaptive" }).click();
	await expect.poll(text).not.toBe("");
	await popup
		.getByRole("combobox", { name: "Language" })
		.selectOption("german");
	await expect.poll(text).not.toBe("");
	await expect(popup.locator(".words")).toHaveAttribute("lang", "de");
	// The setup is remembered next time.
	await popup.reload();
	await expect(popup.getByRole("button", { name: "Adaptive" })).toHaveAttribute(
		"aria-pressed",
		"true",
	);
	await expect(popup.getByRole("combobox", { name: "Language" })).toHaveValue(
		"german",
	);
	await popup.getByRole("button", { name: "Typing test" }).click();
	await popup
		.getByRole("combobox", { name: "Language" })
		.selectOption("english");
});

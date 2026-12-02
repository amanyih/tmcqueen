import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
	type BrowserContext,
	chromium,
	expect,
	type Page,
	test,
} from "@playwright/test";

/** The extension API, as seen inside its service worker (where these run). */
declare const chrome: {
	tabs: {
		query: (q: object) => Promise<{ id?: number }[]>;
		sendMessage: (id: number, message: object) => Promise<unknown>;
	};
	storage: {
		local: { get: (key: string) => Promise<Record<string, unknown>> };
	};
};

const HERE = dirname(fileURLToPath(import.meta.url));
const EXT = resolve(HERE, "../.output/chrome-mv3");
const PAGE = "http://article.test/";
const HTML = readFileSync(resolve(HERE, "fixture.html"), "utf8");

let context: BrowserContext;
let page: Page;

test.beforeAll(async () => {
	context = await chromium.launchPersistentContext("", {
		channel: "chromium",
		args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`],
		viewport: { width: 1200, height: 800 },
	});
	await context.route("http://article.test/**", (route) =>
		route.fulfill({ contentType: "text/html", body: HTML }),
	);
	// The same page behind a strict Content-Security-Policy.
	await context.route("http://strict.test/**", (route) =>
		route.fulfill({
			contentType: "text/html",
			body: HTML,
			headers: {
				"Content-Security-Policy":
					"default-src 'none'; style-src 'self'; script-src 'unsafe-inline'",
			},
		}),
	);
});
test.afterAll(() => context.close());

test.beforeEach(async () => {
	page = await context.newPage();
	page.on("console", (m) => {
		if (m.type() === "error" || m.type() === "warning")
			console.log("console:", m.text());
	});
	page.on("pageerror", (e) => console.log("pageerror:", e.message));
	await page.goto(PAGE);
	// The content script is ready once it has added its listeners.
	await page.waitForTimeout(400);
});
test.afterEach(() => page.close());

async function select(id: string) {
	await page.evaluate((id) => {
		const range = document.createRange();
		range.selectNodeContents(document.getElementById(id) as Node);
		const sel = getSelection() as Selection;
		sel.removeAllRanges();
		sel.addRange(range);
	}, id);
}

/** Selects by dragging, as a person would, so the chip shows. */
async function dragSelect(id: string) {
	const box = await page.locator(`#${id}`).boundingBox();
	if (!box) throw new Error("no box");
	await page.mouse.move(box.x + 1, box.y + 4);
	await page.mouse.down();
	await page.mouse.move(box.x + box.width - 2, box.y + box.height - 6, {
		steps: 8,
	});
	await page.mouse.up();
}

/** Screenshots for review, when SHOTS names a folder. */
const shot = async (name: string) => {
	if (process.env.SHOTS)
		await page.screenshot({ path: `${process.env.SHOTS}/${name}.png` });
};

const highlight = (name: string) =>
	page.evaluate((n) => {
		const h = CSS.highlights.get(n);
		return h ? [...h].map((r) => r.toString()).join("") : null;
	}, name);

test("select, press Type this, type the paragraph, see the result", async () => {
	await dragSelect("first");
	const chip = page.locator("keys-typing").last();
	await expect(chip).toBeAttached();
	// The chip lives in a closed shadow root; click where it's drawn.
	const sel = await page.evaluate(() => {
		// The chip sits just above the selection's first line.
		const first = getSelection()?.getRangeAt(0).getClientRects()[0];
		return first ? { x: first.left + 40, y: first.top - 22 } : null;
	});
	if (!sel) throw new Error("no selection on screen");
	await page.mouse.click(sel.x, sel.y);

	// Typing in place: the text is the page's, cleaned up for a keyboard.
	await expect
		.poll(() => highlight("keys-ext-pending"))
		.toContain("quick brown");
	const target =
		'The quick brown fox jumps over the lazy dog. It\'s a sentence with every letter - and "quotes" too.';
	await page.keyboard.type(target.slice(0, 20), { delay: 15 });
	expect(await highlight("keys-ext-correct")).toContain("The quick brown fox");
	// A mistake shows as incorrect; backspace fixes it.
	await page.keyboard.type("x");
	expect(await highlight("keys-ext-incorrect")).toBeTruthy();
	await page.waitForTimeout(700);
	await shot("typing");
	await page.keyboard.press("Backspace");
	await page.keyboard.type(target.slice(20), { delay: 10 });

	// Page shortcuts never saw the typing.
	expect(
		await page.evaluate(
			() => (window as unknown as { pageKeys: string[] }).pageKeys,
		),
	).toEqual([]);
	// The page's DOM is untouched (hidden text stayed hidden and unread).
	expect(await page.locator("#first").innerHTML()).toContain("SECRET");

	// The result card.
	const results = await page.evaluate(async () => {
		await new Promise((r) => setTimeout(r, 200));
		return document.querySelectorAll("keys-typing").length;
	});
	expect(results).toBeGreaterThan(0);
	await shot("result");
	await page.keyboard.press("Enter"); // next paragraph
	await expect
		.poll(() => highlight("keys-ext-pending"))
		.toContain(
			"A second paragraph follows,with a line break and some emphasis inside it.",
		);
	await page.keyboard.press("Escape");
	await expect.poll(() => highlight("keys-ext-pending")).toBeNull();
	expect(await page.locator("keys-typing").count()).toBe(0);
});

test("shortcut types the paragraph under the pointer", async () => {
	const box = await page.locator("#fourth").boundingBox();
	if (!box) throw new Error("no paragraph box");
	await page.mouse.move(box.x + 20, box.y + 8);
	const [worker] = context.serviceWorkers();
	const sw = worker ?? (await context.waitForEvent("serviceworker"));
	// Same path as the keyboard shortcut: the background asks the tab to start.
	await sw.evaluate(async () => {
		const [tab] = await chrome.tabs.query({
			active: true,
			lastFocusedWindow: true,
		});
		await chrome.tabs.sendMessage(tab.id as number, {
			type: "keys:start",
			from: "shortcut",
		});
	});
	await expect
		.poll(() => highlight("keys-ext-pending"))
		.toContain("The last paragraph on the page");
	await page.keyboard.type(
		"The last paragraph on the page has enough words to type as well.",
		{ delay: 5 },
	);
	await page.waitForTimeout(300);
	const stored = await sw.evaluate(
		async () =>
			(await chrome.storage.local.get("results")).results as {
				source: string;
				site: string;
				accuracy: number;
				wpm: number;
			}[],
	);
	expect(stored[0].source).toBe("page");
	expect(stored[0].site).toBe("article.test");
	expect(stored[0].accuracy).toBe(100);
	expect(stored[0].wpm).toBeGreaterThan(0);
});

test("too-short text doesn't start; clicking away pauses", async () => {
	await select("third");
	const [sw] = context.serviceWorkers();
	await sw.evaluate(async () => {
		const [tab] = await chrome.tabs.query({
			active: true,
			lastFocusedWindow: true,
		});
		await chrome.tabs.sendMessage(tab.id as number, {
			type: "keys:start",
			from: "menu",
		});
	});
	await page.waitForTimeout(300);
	expect(await highlight("keys-ext-pending")).toBeNull();

	await select("second");
	await sw.evaluate(async () => {
		const [tab] = await chrome.tabs.query({
			active: true,
			lastFocusedWindow: true,
		});
		await chrome.tabs.sendMessage(tab.id as number, {
			type: "keys:start",
			from: "menu",
		});
	});
	await expect
		.poll(() => highlight("keys-ext-pending"))
		.toContain("second paragraph");
	await page.keyboard.type("A sec");
	await page.locator("#search").click();
	await page.keyboard.type("hello");
	// Typing in the page's own field works normally while paused.
	await expect(page.locator("#search")).toHaveValue("hello");
	expect(await highlight("keys-ext-correct")).toBe("A sec");
});

test("typographic and invisible characters become typable text", async () => {
	await select("odd");
	const [sw] = context.serviceWorkers();
	await sw.evaluate(async () => {
		const [tab] = await chrome.tabs.query({
			active: true,
			lastFocusedWindow: true,
		});
		await chrome.tabs.sendMessage(tab.id as number, {
			type: "keys:start",
			from: "menu",
		});
	});
	// No-break space, emoji, soft hyphen, ellipsis and curly apostrophe.
	const text = "Tea time is cooperative... isn't it?";
	await expect.poll(() => highlight("keys-ext-pending")).toBeTruthy();
	await page.keyboard.type(text, { delay: 10 });
	await page.waitForTimeout(300);
	const stored = await sw.evaluate(
		async () =>
			(await chrome.storage.local.get("results")).results as {
				accuracy: number;
				chars: number;
			}[],
	);
	expect(stored[0].accuracy).toBe(100);
	expect(stored[0].chars).toBe(text.length);
});

test("long selections are typed in chunks that end at a sentence", async () => {
	await select("long");
	const [sw] = context.serviceWorkers();
	await sw.evaluate(async () => {
		const [tab] = await chrome.tabs.query({
			active: true,
			lastFocusedWindow: true,
		});
		await chrome.tabs.sendMessage(tab.id as number, {
			type: "keys:start",
			from: "menu",
		});
	});
	await expect.poll(() => highlight("keys-ext-pending")).toBeTruthy();
	const first = (await highlight("keys-ext-pending")) ?? "";
	expect(first.length).toBeLessThanOrEqual(600);
	expect(first.length).toBeGreaterThan(240);
	expect(first.trimEnd().endsWith(".")).toBe(true);
});

test("works under a strict Content-Security-Policy, adding no elements", async () => {
	await page.goto("http://strict.test/");
	await page.waitForTimeout(400);
	const before = await page.evaluate(
		() => document.querySelectorAll("style, link").length,
	);
	await select("first");
	const [sw] = context.serviceWorkers();
	await sw.evaluate(async () => {
		const [tab] = await chrome.tabs.query({
			active: true,
			lastFocusedWindow: true,
		});
		await chrome.tabs.sendMessage(tab.id as number, {
			type: "keys:start",
			from: "menu",
		});
	});
	await expect
		.poll(() => highlight("keys-ext-pending"))
		.toContain("quick brown");
	await page.keyboard.type("The quick", { delay: 10 });
	expect(await highlight("keys-ext-correct")).toBe("The quick");
	// Letter colours are on the page through a constructed stylesheet.
	const sheets = await page.evaluate(() =>
		document.adoptedStyleSheets.some((sheet) =>
			[...sheet.cssRules].some((r) => r.cssText.includes("keys-ext-correct")),
		),
	);
	expect(sheets).toBe(true);
	expect(
		await page.evaluate(() => document.querySelectorAll("style, link").length),
	).toBe(before);
	await page.keyboard.press("Escape");
	expect(
		await page.evaluate(() =>
			document.adoptedStyleSheets.some((sheet) =>
				[...sheet.cssRules].some((r) => r.cssText.includes("keys-ext-correct")),
			),
		),
	).toBe(false);
});

test("stops cleanly when the page replaces the text", async () => {
	await select("second");
	const [sw] = context.serviceWorkers();
	await sw.evaluate(async () => {
		const [tab] = await chrome.tabs.query({
			active: true,
			lastFocusedWindow: true,
		});
		await chrome.tabs.sendMessage(tab.id as number, {
			type: "keys:start",
			from: "menu",
		});
	});
	await expect
		.poll(() => highlight("keys-ext-pending"))
		.toContain("second paragraph");
	await page.keyboard.type("A sec");
	await page.evaluate(() => {
		(document.getElementById("second") as HTMLElement).textContent =
			"Re-rendered.";
	});
	await expect.poll(() => highlight("keys-ext-pending")).toBeNull();
	expect(await page.locator("keys-typing").count()).toBeLessThanOrEqual(1);
});

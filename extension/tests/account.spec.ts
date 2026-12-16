import { execSync } from "node:child_process";
import { createServer, type Server } from "node:http";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
	type BrowserContext,
	chromium,
	expect,
	type Page,
	test,
	type Worker,
} from "@playwright/test";

declare const chrome: {
	storage: {
		local: {
			get: (key: string) => Promise<Record<string, unknown>>;
			set: (items: Record<string, unknown>) => Promise<void>;
			clear: () => Promise<void>;
		};
	};
};

/**
 * Linking the extension to a Keys account. The extension is built against
 * a stand-in Keys site and API on this machine.
 */
const HERE = dirname(fileURLToPath(import.meta.url));
const PORT = 4599;
const SITE = `http://localhost:${PORT}`;
const EXT = resolve(HERE, "../.output-test/chrome-mv3");
const GOOD = `kx_${"a".repeat(43)}`;
const STALE = `kx_${"b".repeat(43)}`;

type Sent = { results: Array<Record<string, unknown>> };
const api = {
	sent: [] as Sent[],
	unlinked: 0,
	/** The server forgot this browser's token. */
	revoked: false,
};

/** The site's link page, reduced to its handshake with the extension. */
const linkPage = (token: string) => `<!doctype html><meta charset="utf-8">
<p id="status">waiting</p><button id="go">Link this browser</button>
<script>
addEventListener("message", (e) => {
  if (e.source !== window) return;
  if (e.data?.type === "keys:here") document.body.dataset.here = "1";
  if (e.data?.type === "keys:linked")
    document.getElementById("status").textContent = e.data.ok ? "linked " + e.data.displayName : "failed " + e.data.error;
});
postMessage({ type: "keys:ping" }, location.origin);
go.onclick = () => postMessage({ type: "keys:link", token: ${JSON.stringify(token)} }, location.origin);
</script>`;

let server: Server;
let context: BrowserContext;
let worker: Worker;
let popupUrl: string;

test.beforeAll(async () => {
	execSync("pnpm exec wxt build", {
		cwd: resolve(HERE, ".."),
		stdio: "ignore",
		env: {
			...process.env,
			KEYS_OUT_DIR: ".output-test",
			WXT_KEYS_SITE: SITE,
			WXT_KEYS_API: `${SITE}/api`,
		},
	});
	server = createServer((req, res) => {
		const auth = req.headers.authorization ?? "";
		const ok = auth === `Bearer ${GOOD}` && !api.revoked;
		const json = (status: number, body: unknown) => {
			res.writeHead(status, { "Content-Type": "application/json" });
			res.end(JSON.stringify(body));
		};
		if (req.url?.startsWith("/extension/link")) {
			const token = new URL(req.url, SITE).searchParams.get("token") ?? GOOD;
			res.writeHead(200, { "Content-Type": "text/html" });
			res.end(linkPage(token));
			return;
		}
		if (!req.url?.startsWith("/api/extension/")) return json(404, {});
		if (!ok)
			return json(401, { message: "This browser is not linked any more" });
		if (req.url === "/api/extension/me")
			return json(200, {
				data: { username: "ada", displayName: "Ada", avatar: "" },
			});
		if (req.url === "/api/extension/session" && req.method === "DELETE") {
			api.unlinked++;
			return json(200, { data: { unlinked: 1 } });
		}
		if (req.url === "/api/extension/results" && req.method === "POST") {
			let body = "";
			req.on("data", (c) => {
				body += c;
			});
			req.on("end", () => {
				const sent = JSON.parse(body) as Sent;
				api.sent.push(sent);
				const ids = sent.results.map((r) => r.id);
				json(200, { data: { saved: ids.length, ids } });
			});
			return;
		}
		json(404, {});
	});
	await new Promise<void>((done) => server.listen(PORT, done));
	context = await chromium.launchPersistentContext("", {
		channel: "chromium",
		args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`],
	});
	worker =
		context.serviceWorkers()[0] ??
		(await context.waitForEvent("serviceworker"));
	popupUrl = `chrome-extension://${new URL(worker.url()).host}/popup.html`;
});
test.afterAll(async () => {
	await context?.close();
	server?.close();
});
test.beforeEach(async () => {
	api.sent = [];
	api.unlinked = 0;
	api.revoked = false;
	await worker.evaluate(() => chrome.storage.local.clear());
});

const stored = (key: string) =>
	worker.evaluate((k) => chrome.storage.local.get(k).then((s) => s[k]), key);

const result = (id: string, synced = false) => ({
	id,
	at: Date.now() - 60_000,
	source: "page",
	wpm: 64.2,
	rawWpm: 66,
	accuracy: 97.5,
	durationMs: 30_000,
	chars: 160,
	mistakes: 4,
	site: "en.wikipedia.org",
	keyStats: { a: [10, 1, 1200, 9] },
	bigramStats: {},
	synced,
});

async function openPopup(): Promise<Page> {
	const popup = await context.newPage();
	await popup.setViewportSize({ width: 480, height: 640 });
	await popup.goto(popupUrl);
	await popup.getByRole("button", { name: "Settings" }).click();
	return popup;
}

test("linking on the Keys site carries over what was typed before", async () => {
	await worker.evaluate(
		(r) => chrome.storage.local.set({ results: r }),
		[result("before-1"), result("before-2"), result("old-sent", true)],
	);
	const page = await context.newPage();
	await page.goto(`${SITE}/extension/link`);
	await expect(page.locator("body")).toHaveAttribute("data-here", "1");
	await page.getByRole("button", { name: "Link this browser" }).click();
	await expect(page.locator("#status")).toHaveText("linked Ada");

	await expect.poll(() => api.sent.length).toBe(1);
	const sent = api.sent[0].results;
	expect(sent.map((r) => r.id)).toEqual(["before-1", "before-2"]);
	// Never where it was typed.
	expect(sent[0]).not.toHaveProperty("site");
	expect(sent[0]).toMatchObject({
		source: "page",
		language: "english",
		wpm: 64.2,
		keyStats: { a: [10, 1, 1200, 9] },
	});
	await expect
		.poll(async () =>
			((await stored("results")) as { synced: boolean }[]).every(
				(r) => r.synced,
			),
		)
		.toBe(true);

	const popup = await openPopup();
	const account = popup.getByRole("region", { name: "Account" });
	await expect(account).toContainText("Linked to Ada (@ada).");
	await expect(account).toContainText("tunes Smart practice");
	await page.close();
	await popup.close();
});

test("only the Keys site itself can link", async () => {
	const page = await context.newPage();
	// Same server, different origin.
	await page.goto(`http://127.0.0.1:${PORT}/extension/link`);
	await page.getByRole("button", { name: "Link this browser" }).click();
	await page.waitForTimeout(800);
	await expect(page.locator("#status")).toHaveText("waiting");
	expect(await stored("account")).toBeUndefined();
	await page.close();
});

test("a stale token from the site is refused", async () => {
	const page = await context.newPage();
	await page.goto(`${SITE}/extension/link?token=${STALE}`);
	await page.getByRole("button", { name: "Link this browser" }).click();
	await expect(page.locator("#status")).toHaveText(
		"failed That code has expired. Get a new one on Keys.",
	);
	expect(await stored("account")).toBeUndefined();
	await page.close();
});

test("a link code can be pasted into the popup", async () => {
	const popup = await openPopup();
	const account = popup.getByRole("region", { name: "Account" });
	const code = account.getByLabel("Link code");
	const go = account.getByRole("button", { name: "Link", exact: true });

	await code.fill("hello");
	await go.click();
	await expect(account.getByRole("alert")).toHaveText(
		"That isn't a Keys link code.",
	);
	await code.fill(STALE);
	await go.click();
	await expect(account.getByRole("alert")).toHaveText(
		"That code has expired. Get a new one on Keys.",
	);
	await code.fill(`  ${GOOD} `);
	await go.click();
	await expect(account).toContainText("Linked to Ada (@ada).");
	expect(await stored("account")).toMatchObject({
		token: GOOD,
		username: "ada",
	});
	await popup.close();
});

test("Link to Keys opens the site's link page", async () => {
	const popup = await openPopup();
	const opened = context.waitForEvent("page");
	await popup.getByRole("button", { name: "Link to Keys" }).click();
	expect((await opened).url()).toBe(`${SITE}/extension/link`);
	await popup.close();
});

test("a test typed while linked is sent straight away", async () => {
	await worker.evaluate(
		(token) =>
			chrome.storage.local.set({
				account: { token, username: "ada", displayName: "Ada", avatar: "" },
			}),
		GOOD,
	);
	const popup = await context.newPage();
	await popup.setViewportSize({ width: 480, height: 600 });
	await popup.goto(popupUrl);
	await popup.getByRole("button", { name: "Words", exact: true }).click();
	await popup.getByRole("button", { name: "25", exact: true }).click();
	const words = await popup
		.locator(".words-inner")
		.evaluate((el) => (el.textContent ?? "").replace(/ /g, " "));
	await popup.keyboard.type(words, { delay: 5 });
	await expect(
		popup.getByRole("region", { name: "Your result" }),
	).toBeVisible();

	await expect.poll(() => api.sent.length).toBeGreaterThan(0);
	const [sent] = api.sent.at(-1)?.results ?? [];
	expect(sent).toMatchObject({
		source: "test",
		label: "25 words",
		language: "english",
		accuracy: 100,
	});
	expect(Object.keys(sent.keyStats as object).length).toBeGreaterThan(3);
	await popup.close();
});

test("unlinking forgets the account here and on Keys", async () => {
	await worker.evaluate(
		(token) =>
			chrome.storage.local.set({
				account: { token, username: "ada", displayName: "Ada", avatar: "" },
			}),
		GOOD,
	);
	const popup = await openPopup();
	const account = popup.getByRole("region", { name: "Account" });
	await account.getByRole("button", { name: "Unlink" }).click();
	await expect(
		account.getByRole("button", { name: "Link to Keys" }),
	).toBeVisible();
	expect(api.unlinked).toBe(1);
	expect(await stored("account")).toBeUndefined();
	await popup.close();
});

test("a link revoked on Keys is forgotten, and results stay here", async () => {
	await worker.evaluate(
		([token, r]) =>
			chrome.storage.local.set({
				account: { token, username: "ada", displayName: "Ada", avatar: "" },
				results: r,
			}),
		[GOOD, [result("kept")]] as const,
	);
	api.revoked = true;
	const popup = await openPopup();
	const account = popup.getByRole("region", { name: "Account" });
	await expect(
		account.getByRole("button", { name: "Link to Keys" }),
	).toBeVisible();
	expect(await stored("account")).toBeUndefined();
	expect(await stored("results")).toEqual([
		expect.objectContaining({ id: "kept", synced: false }),
	]);
	await popup.close();
});

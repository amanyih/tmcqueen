import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium, expect, test } from "@playwright/test";

// Screenshots for review only (run with SHOTS=<folder>).
test.skip(!process.env.SHOTS, "review screenshots");
const HERE = dirname(fileURLToPath(import.meta.url));
const EXT = resolve(HERE, "../.output/chrome-mv3");
const HTML = readFileSync(resolve(HERE, "fixture.html"), "utf8").replace(
	"color: #222; background: #fff;",
	"color: #ddd; background: #16181d;",
);

test("dark page, chip and popup", async () => {
	const context = await chromium.launchPersistentContext("", {
		channel: "chromium",
		args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`],
		viewport: { width: 1200, height: 700 },
	});
	await context.route("http://dark.test/**", (r) =>
		r.fulfill({ contentType: "text/html", body: HTML }),
	);
	const page = await context.newPage();
	await page.goto("http://dark.test/");
	await page.waitForTimeout(400);
	const box = await page.locator("#first").boundingBox();
	if (!box) throw new Error("no box");
	await page.mouse.move(box.x + 1, box.y + 4);
	await page.mouse.down();
	await page.mouse.move(box.x + box.width - 2, box.y + box.height - 6, {
		steps: 8,
	});
	await page.mouse.up();
	await page.waitForTimeout(500);
	await page.screenshot({ path: `${process.env.SHOTS}/dark-chip.png` });
	const at = await page.evaluate(() => {
		// The chip sits just above the selection's first line.
		const first = getSelection()?.getRangeAt(0).getClientRects()[0];
		return first ? { x: first.left + 40, y: first.top - 22 } : null;
	});
	if (!at) throw new Error("no selection on screen");
	await page.mouse.click(at.x, at.y);
	await page.waitForTimeout(300);
	await page.keyboard.type("The quick brown fox jumps ovr", { delay: 30 });
	await page.waitForTimeout(800);
	await page.screenshot({ path: `${process.env.SHOTS}/dark-typing.png` });
	await page.keyboard.press("Escape");

	const [sw] = context.serviceWorkers();
	const id = new URL(sw.url()).host;
	const popup = await context.newPage();
	await popup.setViewportSize({ width: 344, height: 560 });
	await popup.goto(`chrome-extension://${id}/popup.html`);
	await popup.waitForTimeout(500);
	await popup.screenshot({
		path: `${process.env.SHOTS}/popup.png`,
		fullPage: true,
	});
	await popup.getByRole("button", { name: "Settings" }).click();
	await expect(popup.getByText("Type what you read")).toBeVisible();
	await context.close();
});

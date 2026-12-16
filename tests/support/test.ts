import AxeBuilder from "@axe-core/playwright";
import {
	test as base,
	expect,
	type Locator,
	type Page,
} from "@playwright/test";
import type { AccountKind } from "../fixtures/account";
import { Auth } from "./auth";
import { installDefaults } from "./defaults";
import { Hudson } from "./hudson";
import { SocketServer } from "./socket-io";

type A11y = {
	/** Fails on any WCAG 2.x A/AA violation within `scope` (default: page). */
	check(
		scope?: Locator | string,
		options?: { exclude?: string[] },
	): Promise<void>;
};

type Fixtures = {
	/** Who the test runs as; `test.use({ account: "member" })`. */
	account: AccountKind;
	/**
	 * Let the home page send the visit to today's daily. Off by default so
	 * tests of the home page stay on it.
	 */
	dailyNudge: boolean;
	/** hudson's REST API, answered from fixtures. */
	hudson: Hudson;
	/** Better Auth on the site, with a session you can change. */
	auth: Auth;
	/** hudson's socket.io server (race rooms, notifications). */
	sockets: SocketServer;
	/** Uncaught errors in the page; a test fails if any are left. */
	pageErrors: string[];
	a11y: A11y;
};

export const test = base.extend<Fixtures>({
	account: ["visitor", { option: true }],
	dailyNudge: [false, { option: true }],

	hudson: async ({ auth, account }, use) => {
		const hudson = new Hudson();
		// The account is signed in before the defaults read who it is.
		await auth.signIn(account);
		installDefaults(hudson, auth);
		await use(hudson);
		expect(hudson.unhandled, "hudson calls nothing mocked").toEqual([]);
	},

	// biome-ignore lint/correctness/noEmptyPattern: Playwright reads fixture dependencies from this pattern
	auth: async ({}, use) => {
		const auth = new Auth();
		await use(auth);
		expect(auth.unhandled, "auth calls nothing mocked").toEqual([]);
	},

	// biome-ignore lint/correctness/noEmptyPattern: Playwright reads fixture dependencies from this pattern
	sockets: async ({}, use) => {
		const sockets = new SocketServer();
		// The notification feed only listens; joining is enough.
		sockets.of("notifications");
		await use(sockets);
	},

	// biome-ignore lint/correctness/noEmptyPattern: Playwright reads fixture dependencies from this pattern
	pageErrors: async ({}, use) => {
		const errors: string[] = [];
		await use(errors);
		expect(errors, "uncaught errors in the page").toEqual([]);
	},

	// Every page is wired to the mocks before the test touches it.
	page: async (
		{ page, hudson, auth, sockets, pageErrors, baseURL, dailyNudge },
		use,
	) => {
		page.on("pageerror", (error) => pageErrors.push(error.message));
		if (!dailyNudge)
			await page.addInitScript(() =>
				sessionStorage.setItem("keys:daily-nudged", "1"),
			);
		await auth.install(page, baseURL ?? "http://localhost:3000");
		await hudson.install(page);
		await sockets.install(page);
		await use(page);
	},

	a11y: async ({ page }, use) => {
		await use({
			async check(scope, options = {}) {
				await settled(page);
				let builder = new AxeBuilder({ page })
					.withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
					// Experimental (WCAG 2.5.3). Controls here are named for what
					// they set ("Language") and show their value ("English").
					.disableRules(["label-content-name-mismatch"]);
				if (scope) {
					builder = builder.include(
						typeof scope === "string" ? scope : await selectorOf(scope),
					);
				}
				for (const selector of options.exclude ?? []) {
					builder = builder.exclude(selector);
				}
				const { violations } = await builder.analyze();
				expect(
					violations.map((v) => ({
						rule: v.id,
						impact: v.impact,
						help: v.help,
						nodes: v.nodes.slice(0, 3).map((n) => n.target.join(" ")),
					})),
					"accessibility violations",
				).toEqual([]);
			},
		});
	},
});

/** Waits for entrance animations, so colours are checked as they end up. */
async function settled(page: Page) {
	await page.waitForFunction(() =>
		document
			.getAnimations()
			.every(
				(a) =>
					a.playState !== "running" ||
					a.effect?.getTiming().iterations === Number.POSITIVE_INFINITY,
			),
	);
	// framer-motion also animates from script; its entrances end within ~1.5 s.
	await page.waitForTimeout(1500);
}

/** Tags the element so axe can be pointed at it. */
async function selectorOf(locator: Locator) {
	const id = `a11y-${Math.random().toString(36).slice(2)}`;
	await locator.evaluate(
		(el, id) => el.setAttribute("data-a11y-scope", id),
		id,
	);
	return `[data-a11y-scope="${id}"]`;
}

/** Waits until React has hydrated (forms don't drop what's typed). */
export async function hydrated(page: Page) {
	await page.waitForFunction(() =>
		Array.from(document.querySelectorAll("body *")).some((el) =>
			Object.keys(el).some((k) => k.startsWith("__reactFiber")),
		),
	);
}

export { expect };

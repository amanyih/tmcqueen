import { defineConfig, devices } from "@playwright/test";

// E2E_BASE_URL targets an already running deployment (e.g. docker compose);
// otherwise the site is started (CI: the production build) or reused on :3000.
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3000";
const CI = !!process.env.CI;

export default defineConfig({
	timeout: 45_000,
	expect: { timeout: 10_000 },
	forbidOnly: CI,
	retries: CI ? 1 : 0,
	// The dev server compiles routes on demand; a few workers keep it honest.
	workers: CI || process.env.E2E_BASE_URL ? undefined : 3,
	// "github" puts each failure on the run as an annotation, readable without
	// opening the log.
	reporter: CI ? [["list"], ["github"], ["html", { open: "never" }]] : "list",
	use: {
		baseURL,
		trace: "retain-on-failure",
		screenshot: "only-on-failure",
		...devices["Desktop Chrome"],
		viewport: { width: 1440, height: 900 },
	},
	projects: [
		{
			// The site on its own: hudson, Better Auth and sockets are mocked
			// from tests/fixtures, so every behaviour is checked deterministically.
			name: "ui",
			testDir: "./tests/e2e",
			fullyParallel: true,
		},
		{
			// Whole flows against the real stack (hudson, Postgres, Mailpit).
			// Specs skip themselves when a service isn't running.
			name: "integration",
			testDir: "./tests/integration",
			timeout: 90_000,
		},
	],
	webServer: process.env.E2E_BASE_URL
		? undefined
		: {
				command: CI ? "pnpm start --port 3000" : "pnpm run dev --port 3000",
				url: "http://localhost:3000",
				reuseExistingServer: !CI,
				timeout: 120_000,
			},
});

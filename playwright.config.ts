import { defineConfig, devices } from "@playwright/test";

// E2E_BASE_URL targets an already running deployment (e.g. docker compose);
// otherwise the dev server is started/reused on :3000.
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3000";

export default defineConfig({
	testDir: "./tests/e2e",
	timeout: 45_000,
	// The dev server compiles routes on demand and hashes passwords slowly.
	expect: { timeout: 10_000 },
	retries: process.env.CI ? 1 : 0,
	// Multi-browser race specs plus an on-demand-compiling dev server saturate
	// a laptop; two workers keeps timings realistic.
	workers: process.env.CI || process.env.E2E_BASE_URL ? undefined : 2,
	use: {
		baseURL,
		trace: "retain-on-failure",
	},
	projects: [
		{
			name: "chromium",
			use: { ...devices["Desktop Chrome"] },
		},
	],
	webServer: process.env.E2E_BASE_URL
		? undefined
		: {
				command: "pnpm run dev -- --port 3000",
				url: "http://localhost:3000",
				reuseExistingServer: !process.env.CI,
				timeout: 120_000,
			},
});

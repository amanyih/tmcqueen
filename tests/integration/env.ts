import { test } from "@playwright/test";

/** Where the suite points; defaults to the local dev stack. */
export const BASE_URL = process.env.E2E_BASE_URL ?? "http://localhost:3000";
export const HUDSON_URL = process.env.HUDSON_URL ?? "http://localhost:5000/api";
export const MAILPIT_URL = process.env.MAILPIT_URL ?? "http://localhost:8025";

/** Better Auth checks the Origin of API calls made outside the browser. */
export const originHeaders = { Origin: BASE_URL };

async function reachable(url: string) {
	try {
		return (await fetch(url)).ok;
	} catch {
		return false;
	}
}

/** Whether hudson is up (it isn't in the web-only CI). */
export function hudsonRunning() {
	return reachable(`${HUDSON_URL}/health`);
}

/** Skip the current file's tests when hudson isn't running (e.g. web-only CI). */
export function requireHudson() {
	test.beforeAll(async () => {
		test.skip(!(await hudsonRunning()), "Hudson is not running");
	});
}

export function requireMailpit() {
	test.beforeAll(async () => {
		test.skip(
			!(await reachable(`${MAILPIT_URL}/api/v1/info`)),
			"Mailpit is not running",
		);
	});
}

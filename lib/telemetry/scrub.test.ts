import type { ErrorEvent } from "@sentry/browser";
import { describe, expect, it } from "vitest";
import { scrub, withoutQuery } from "./scrub";

const email = ["ada", "example.com"].join("@");

describe("scrub", () => {
	it("keeps only the user's id", () => {
		const event = scrub({
			type: undefined,
			user: { id: "u1", email, ip_address: "1.2.3.4", username: "ada" },
		} as ErrorEvent);
		expect(event.user).toEqual({ id: "u1" });
	});

	it("drops a user without an id entirely", () => {
		const event = scrub({ type: undefined, user: { email } } as ErrorEvent);
		expect(event.user).toEqual({});
	});

	it("keeps the page's path, not its query, headers or cookies", () => {
		const event = scrub({
			type: undefined,
			request: {
				url: "https://keys.example/reset-password?token=secret#x",
				headers: { "User-Agent": "x", Cookie: "session=1" },
				cookies: { session: "1" },
				query_string: "token=secret",
			},
		} as ErrorEvent);
		expect(event.request).toEqual({
			url: "https://keys.example/reset-password",
		});
	});

	it("drops breadcrumbs", () => {
		const event = scrub({
			type: undefined,
			breadcrumbs: [{ message: "clicked" }],
		} as ErrorEvent);
		expect(event.breadcrumbs).toBeUndefined();
	});

	it("masks email addresses in messages", () => {
		const event = scrub({
			type: undefined,
			message: `no account for ${email}`,
			exception: {
				values: [{ type: "Error", value: `mail to ${email} bounced` }],
			},
		} as ErrorEvent);
		expect(event.message).toBe("no account for [email]");
		expect(event.exception?.values?.[0].value).toBe("mail to [email] bounced");
	});
});

describe("withoutQuery", () => {
	it.each([
		["/a?b=1", "/a"],
		["/a#b", "/a"],
		["https://x.example/p?q#h", "https://x.example/p"],
		["/plain", "/plain"],
	])("%s → %s", (url, expected) => {
		expect(withoutQuery(url)).toBe(expected);
	});
});

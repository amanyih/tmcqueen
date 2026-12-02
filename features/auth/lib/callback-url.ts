export const DEFAULT_AFTER_LOGIN = "/typing/practice";

/** Where a brand-new account lands when nothing else was asked for. */
export const WELCOME_URL = "/typing/practice?welcome=1";

/** A new account's first stop: the welcome test, unless a page asked. */
export const afterSignup = (callbackURL: string) =>
	callbackURL === DEFAULT_AFTER_LOGIN ? WELCOME_URL : callbackURL;

/**
 * Only allow same-origin relative paths as post-login destinations to avoid
 * open redirects (e.g. `//evil.com` or `https://evil.com`).
 */
export function safeCallbackURL(raw: unknown): string {
	if (typeof raw !== "string") return DEFAULT_AFTER_LOGIN;
	if (!raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) {
		return DEFAULT_AFTER_LOGIN;
	}
	if (raw === "/login" || raw === "/signup") return DEFAULT_AFTER_LOGIN;
	return raw;
}

export const DEFAULT_AFTER_LOGIN = "/typing/practice";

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

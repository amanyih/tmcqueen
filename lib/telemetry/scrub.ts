import type { ErrorEvent } from "@sentry/browser";

const EMAIL = /[^\s@"'<>/?=&]+@[^\s@"'<>]+\.[a-z]{2,}/gi;

/** A URL without its query and fragment (reset and sign-in links carry tokens there). */
export function withoutQuery(url: string) {
	return url.replace(/[?#].*$/, "");
}

/**
 * Last line of defence against personal data leaving in an error report:
 * the user by id only, no request data beyond the page's path, no
 * breadcrumbs, no email addresses in messages.
 */
export function scrub<E extends ErrorEvent>(event: E): E {
	if (event.user) event.user = event.user.id ? { id: event.user.id } : {};
	const url = event.request?.url;
	delete event.request;
	if (url) event.request = { url: withoutQuery(url) };
	delete event.breadcrumbs;
	for (const value of event.exception?.values ?? []) {
		if (value.value) value.value = value.value.replace(EMAIL, "[email]");
	}
	if (event.message) event.message = event.message.replace(EMAIL, "[email]");
	return event;
}

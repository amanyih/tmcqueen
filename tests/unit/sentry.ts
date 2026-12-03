import * as Sentry from "@sentry/node";

export const DSN = "https://public@sentry.example.test/1";

type SentEvent = Record<string, unknown> & {
	exception: { values: { type: string; value: string }[] };
	tags: Record<string, string>;
	user?: Record<string, string>;
};

/** Captures what would be sent to Sentry. */
export function captureSentry() {
	const events: SentEvent[] = [];
	const transport = (options: Parameters<typeof Sentry.createTransport>[0]) =>
		Sentry.createTransport(options, async (request) => {
			for (const line of String(request.body).split("\n").slice(1)) {
				const item = JSON.parse(line);
				if (item.exception) events.push(item);
			}
			return { statusCode: 200 };
		});
	return { events, transport };
}

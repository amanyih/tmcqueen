import { MAILPIT_URL } from "./env";

/** The first link in the newest email to `to` whose subject matches. */
export async function latestLink(to: string, subject: RegExp): Promise<string> {
	for (let attempt = 0; attempt < 20; attempt++) {
		const res = await fetch(`${MAILPIT_URL}/api/v1/search?query=to:${to}`);
		const { messages } = (await res.json()) as {
			messages: { ID: string; Subject: string }[];
		};
		const message = messages.find((m) => subject.test(m.Subject));
		if (message) {
			const detail = await fetch(`${MAILPIT_URL}/api/v1/message/${message.ID}`);
			const { Text } = (await detail.json()) as { Text: string };
			const link = Text.match(/https?:\/\/\S+/)?.[0];
			if (link) return link;
		}
		await new Promise((resolve) => setTimeout(resolve, 500));
	}
	throw new Error(`No "${subject}" email for ${to}`);
}

import { telemetry } from "@/lib/telemetry/metrics";
import { isBot, parseVital } from "@/lib/web-vitals";

/** A web vital from a visitor's browser (sendBeacon). Always 204. */
export async function POST(request: Request) {
	if (!isBot(request.headers.get("user-agent") ?? "")) {
		const text = await request.text();
		if (text.length <= 1024) {
			let body: unknown;
			try {
				body = JSON.parse(text);
			} catch {
				body = null;
			}
			const vital = parseVital(body);
			if (vital) telemetry.webVital(vital);
		}
	}
	return new Response(null, { status: 204 });
}

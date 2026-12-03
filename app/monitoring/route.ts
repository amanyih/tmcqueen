import { forwardEnvelope } from "@/lib/telemetry/tunnel";

/** The browser's error reports, passed on to Sentry (see tunnel.ts). */
export async function POST(request: Request) {
	const status = await forwardEnvelope(
		await request.text(),
		process.env.NEXT_PUBLIC_SENTRY_DSN,
	);
	return new Response(null, { status });
}

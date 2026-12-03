import { sql } from "drizzle-orm";
import { health } from "@/lib/health";

export const dynamic = "force-dynamic";

/** GET /api/health (live), GET /api/health?ready=1 (database too). */
export async function GET(request: Request) {
	const ready = new URL(request.url).searchParams.has("ready");
	const { status, body } = await health(ready, async () => {
		const { db } = await import("@/lib/db");
		await db.execute(sql`select 1`);
	});
	return Response.json(body, {
		status,
		headers: { "Cache-Control": "no-store" },
	});
}

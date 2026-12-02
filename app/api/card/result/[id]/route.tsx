import {
	fetchSharedResult,
	sharedDailyFrom,
	sharedTestFrom,
} from "@/features/share/shared-result";
import {
	renderDailyCard,
	renderTestCard,
} from "@/features/share/test-card-image";

/** The card for a shared result, drawn from the saved result itself. */
export async function GET(
	_request: Request,
	{ params }: { params: Promise<{ id: string }> },
) {
	const { id } = await params;
	const result = await fetchSharedResult(id);
	if (!result) return new Response("Not found", { status: 404 });
	const daily = sharedDailyFrom(result);
	// A daily's place moves as others play that day; refresh it more often.
	if (daily) return renderDailyCard(daily, "public, max-age=300");
	// A result never changes; only "best" can (when they beat it later).
	return renderTestCard(sharedTestFrom(result), "public, max-age=3600");
}

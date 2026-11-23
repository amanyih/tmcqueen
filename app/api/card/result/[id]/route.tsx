import {
	fetchSharedResult,
	sharedTestFrom,
} from "@/features/share/shared-result";
import { renderTestCard } from "@/features/share/test-card-image";

/** The card for a shared result, drawn from the saved result itself. */
export async function GET(
	_request: Request,
	{ params }: { params: Promise<{ id: string }> },
) {
	const { id } = await params;
	const result = await fetchSharedResult(id);
	if (!result) return new Response("Not found", { status: 404 });
	// A result never changes; only "best" can (when they beat it later).
	return renderTestCard(sharedTestFrom(result), "public, max-age=3600");
}

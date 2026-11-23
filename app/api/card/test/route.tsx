import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { CARD, TestCard } from "@/features/share/cards";
import { cardFonts } from "@/features/share/fonts";
import { decodeSharedTest, sharedTestLabel } from "@/features/share/test-share";

/** The image for a shared test result (link previews and downloads). */
export async function GET(request: NextRequest) {
	const t = decodeSharedTest(request.nextUrl.searchParams);
	return new ImageResponse(
		<TestCard
			wpm={t.wpm}
			accuracy={t.accuracy}
			raw={t.raw}
			consistency={t.consistency}
			test={sharedTestLabel(t)}
			name={t.name}
		/>,
		{
			...CARD,
			fonts: await cardFonts(),
			headers: { "Cache-Control": "public, max-age=31536000, immutable" },
		},
	);
}

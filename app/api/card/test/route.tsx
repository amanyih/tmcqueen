import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { CARD, TestCard } from "@/features/share/cards";
import { cardFonts } from "@/features/share/fonts";
import { qrDataUri, siteHost } from "@/features/share/qr";
import {
	decodeSharedTest,
	sameTestHref,
	sharedTestLabel,
} from "@/features/share/test-share";
import { siteUrl } from "@/lib/urls";

/** The image for a shared test result (link previews and downloads). */
export async function GET(request: NextRequest) {
	const t = decodeSharedTest(request.nextUrl.searchParams);
	const site = siteUrl();
	return new ImageResponse(
		<TestCard
			wpm={t.wpm}
			accuracy={t.accuracy}
			raw={t.raw}
			consistency={t.consistency}
			burst={t.burst}
			seconds={t.seconds}
			chars={t.chars}
			series={t.series}
			weakKeys={t.weakKeys}
			best={t.best}
			test={sharedTestLabel(t)}
			name={t.name}
			qr={await qrDataUri(`${site}${sameTestHref(t)}`)}
			site={siteHost(site)}
		/>,
		{
			...CARD,
			fonts: await cardFonts(),
			headers: { "Cache-Control": "public, max-age=31536000, immutable" },
		},
	);
}

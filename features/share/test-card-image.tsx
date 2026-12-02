import { ImageResponse } from "next/og";
import { siteUrl } from "@/lib/urls";
import { CARD, DailyCard, type DailyCardData, TestCard } from "./cards";
import { cardFonts } from "./fonts";
import { qrDataUri, siteHost } from "./qr";
import { type SharedTest, sameTestHref, sharedTestLabel } from "./test-share";

/** A practice card image; its QR code opens the same test. */
export async function renderTestCard(t: SharedTest, cacheControl: string) {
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
			headers: { "Cache-Control": cacheControl },
		},
	);
}

/** A daily challenge card; its QR code opens today's daily. */
export async function renderDailyCard(
	d: Omit<DailyCardData, "qr" | "site">,
	cacheControl: string,
) {
	const site = siteUrl();
	return new ImageResponse(
		<DailyCard
			{...d}
			qr={await qrDataUri(`${site}/typing/practice?kind=daily`)}
			site={siteHost(site)}
		/>,
		{
			...CARD,
			fonts: await cardFonts(),
			headers: { "Cache-Control": cacheControl },
		},
	);
}

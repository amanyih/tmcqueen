import { ImageResponse } from "next/og";
import { CARD, SiteCard } from "@/features/share/cards";
import { cardFonts } from "@/features/share/fonts";

export const alt =
	"Keys: typing tests, practice that targets your weak keys, and live races";
export const size = CARD;
export const contentType = "image/png";

/** The site's link preview (pages with their own card override it). */
export default async function OpenGraphImage() {
	return new ImageResponse(<SiteCard />, {
		...CARD,
		fonts: await cardFonts(),
	});
}

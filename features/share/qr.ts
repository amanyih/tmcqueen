import QRCode from "qrcode";

/** A QR code for a share card, as a data URI <img> can show. */
export async function qrDataUri(url: string) {
	const svg = await QRCode.toString(url, {
		type: "svg",
		margin: 0,
		errorCorrectionLevel: "M",
		color: { dark: "#1a1616", light: "#ffffff" },
	});
	return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

/** "keys.amanuelh.com" from "https://keys.amanuelh.com". */
export function siteHost(url: string) {
	try {
		return new URL(url).host;
	} catch {
		return url.replace(/^https?:\/\//, "");
	}
}

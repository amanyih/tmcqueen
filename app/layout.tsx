import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import type { Metadata, Viewport } from "next";
import { WebVitals } from "@/features/shared/components/web-vitals";
import { Providers } from "@/features/shared/providers";
import {
	colorSchemeScript,
	DEFAULT_COLOR_SCHEME,
} from "@/features/shared/theme/color-schemes";
import { siteUrl } from "@/lib/urls";
import "./globals.css";

const DESCRIPTION =
	"Type fast, see exactly where you lose speed, and race your friends live in Typing McQueen.";

export const metadata: Metadata = {
	// Absolute URLs for link previews (share cards, race invites).
	metadataBase: new URL(siteUrl()),
	title: {
		default: "Keys: typing tests, practice and races",
		template: "%s · Keys",
	},
	description: DESCRIPTION,
	applicationName: "Keys",
	openGraph: {
		type: "website",
		siteName: "Keys",
		title: "Keys: typing tests, practice and races",
		description: DESCRIPTION,
	},
	twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
	themeColor: [
		{ media: "(prefers-color-scheme: light)", color: "#fcfcfc" },
		{ media: "(prefers-color-scheme: dark)", color: "#121111" },
	],
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		// next-themes and the color-scheme script adjust <html> before hydration.
		<html
			lang="en"
			data-theme={DEFAULT_COLOR_SCHEME}
			className={`${GeistSans.variable} ${GeistMono.variable}`}
			suppressHydrationWarning
		>
			<head>
				{/* biome-ignore lint/security/noDangerouslySetInnerHtml: static, first-party script */}
				<script dangerouslySetInnerHTML={{ __html: colorSchemeScript }} />
			</head>
			<body className="flex min-h-screen flex-col bg-background text-foreground">
				<WebVitals />
				<Providers>{children}</Providers>
			</body>
		</html>
	);
}

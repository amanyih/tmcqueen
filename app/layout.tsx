import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";
import type { Metadata, Viewport } from "next";
import { Providers } from "@/features/shared/providers";
import {
	colorSchemeScript,
	DEFAULT_COLOR_SCHEME,
} from "@/features/shared/theme/color-schemes";
import "./globals.css";

export const metadata: Metadata = {
	title: { default: "Typing McQueen", template: "%s · Typing McQueen" },
	description:
		"Practice touch typing in English or Amharic and race friends in real time.",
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
				<Providers>{children}</Providers>
			</body>
		</html>
	);
}

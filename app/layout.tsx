import type { Metadata } from "next";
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

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		// next-themes and the color-scheme script adjust <html> before hydration.
		<html lang="en" data-theme={DEFAULT_COLOR_SCHEME} suppressHydrationWarning>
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

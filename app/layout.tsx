import type { Metadata } from "next";
import { Providers } from "@/features/shared/providers";
import "./globals.css";

export const metadata: Metadata = {
	title: "Typing McQueen",
	description: "A typing practice and racing game",
};

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang="en">
			<body className="flex flex-col min-h-screen">
				<Providers>{children}</Providers>
			</body>
		</html>
	);
}

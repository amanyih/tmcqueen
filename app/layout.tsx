import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Providers } from "@/features/shared/providers";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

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
			<body className={`${inter.className} flex flex-col min-h-screen`}>
				<Providers>{children}</Providers>
			</body>
		</html>
	);
}

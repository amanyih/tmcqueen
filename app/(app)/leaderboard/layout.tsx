import type { Metadata } from "next";

export const metadata: Metadata = {
	title: "Leaderboard",
	description:
		"The fastest verified typists for each test length, with accuracy and consistency.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
	return children;
}

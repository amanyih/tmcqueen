import type { Metadata } from "next";

export const metadata: Metadata = {
	title: "Typing races",
	description:
		"Race other typists live. Join an open lobby or start one and share the link.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
	return children;
}

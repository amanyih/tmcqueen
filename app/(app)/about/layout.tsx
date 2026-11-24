import type { Metadata } from "next";

export const metadata: Metadata = {
	title: "About",
	description:
		"How Keys measures your typing, what adaptive practice does, and what is public on your profile.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
	return children;
}

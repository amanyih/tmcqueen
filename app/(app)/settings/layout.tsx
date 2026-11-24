import type { Metadata } from "next";

export const metadata: Metadata = {
	title: "Settings",
	description: "Theme, typing and keyboard preferences.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
	return children;
}

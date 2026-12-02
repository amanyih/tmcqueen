import type { Metadata } from "next";

export const metadata: Metadata = {
	title: "Daily challenge",
	description:
		"The same 30 words for everyone, every day. Your first run counts: see where you placed, against everyone or just your friends.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
	return children;
}

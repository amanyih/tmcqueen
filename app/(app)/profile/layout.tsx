import type { Metadata } from "next";

export const metadata: Metadata = {
	title: "Your profile",
	description: "Your typing history, bests, keys and races.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
	return children;
}

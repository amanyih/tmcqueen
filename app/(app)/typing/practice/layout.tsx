import type { Metadata } from "next";
import { KeyboardNotice } from "@/features/shared/components/keyboard-notice";

export const metadata: Metadata = {
	title: "Typing practice",
	description:
		"Typing tests, adaptive practice that targets your weak keys, drills and lessons, with a detailed report after every test.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
	return (
		<>
			{children}
			<KeyboardNotice />
		</>
	);
}

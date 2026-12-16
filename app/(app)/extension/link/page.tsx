import type { Metadata } from "next";
import { LinkExtension } from "@/features/extension/link-extension";

export const metadata: Metadata = {
	title: "Link the extension",
	robots: { index: false },
};

export default function LinkExtensionPage() {
	return (
		<main className="px-4 py-16">
			<LinkExtension />
		</main>
	);
}

import type { Metadata } from "next";
import { Footer, Navbar } from "@/features/shared/components";
import { StatusPage } from "@/features/shared/components/status-page";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
	return (
		<>
			<Navbar />
			<StatusPage
				code="404"
				title="There's nothing at this address"
				actions={[
					{
						label: "Take a typing test",
						href: "/typing/practice",
						primary: true,
					},
					{ label: "Races", href: "/typing/race" },
					{ label: "Home", href: "/" },
				]}
			>
				The link may be mistyped, or what it pointed to was removed.
			</StatusPage>
			<Footer />
		</>
	);
}

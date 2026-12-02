import { Walkthrough } from "@/features/account/walkthrough";
import { Footer, Navbar } from "@/features/shared/components";
import { PreferencesEffects } from "@/features/shared/components/preferences-effects";
import { VerifyEmailBanner } from "@/features/shared/components/verify-email-banner";

export default function AppLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<>
			<a
				href="#content"
				className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:text-primary-foreground"
			>
				Skip to content
			</a>
			<PreferencesEffects />
			<Navbar />
			<VerifyEmailBanner />
			<div
				id="content"
				tabIndex={-1}
				className="flex flex-1 flex-col outline-none"
			>
				{children}
			</div>
			<Footer />
			<Walkthrough />
		</>
	);
}

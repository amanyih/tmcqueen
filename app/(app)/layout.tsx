import { Footer, Navbar } from "@/features/shared/components";
import { VerifyEmailBanner } from "@/features/shared/components/verify-email-banner";

export default function AppLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<>
			<Navbar />
			<VerifyEmailBanner />
			{children}
			<Footer />
		</>
	);
}

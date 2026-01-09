import { Modal } from "@/components/common";
import { Footer, Navbar } from "@/components/layout";

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<>
			<Modal />
			<Navbar />
			{children}
			<Footer />
		</>
	);
}

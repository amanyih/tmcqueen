import { Modal, Footer, Navbar } from "@/features/shared/components";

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

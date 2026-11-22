import { Logo } from "@/features/shared/components/Logo";
import { ThemeToggle } from "@/features/shared/components/theme-toggle";

export default function AuthLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<div className="relative flex min-h-screen flex-col bg-[radial-gradient(60rem_30rem_at_50%_-10%,hsl(var(--primary)/0.08),transparent)]">
			<header className="container flex h-14 items-center justify-between">
				<Logo />
				<ThemeToggle />
			</header>
			<div className="-mt-14 flex-1 [&>div]:min-h-screen">{children}</div>
		</div>
	);
}

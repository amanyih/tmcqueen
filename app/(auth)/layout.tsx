import { AuthShowcase } from "@/features/auth/components/auth-showcase";
import { Logo } from "@/features/shared/components/Logo";
import { ThemeToggle } from "@/features/shared/components/theme-toggle";

export default function AuthLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<div className="grid min-h-screen lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
			<AuthShowcase />
			<div className="relative flex min-h-screen flex-col bg-[radial-gradient(hsl(var(--border))_1px,transparent_1px)] [background-size:22px_22px]">
				<header className="flex h-16 items-center justify-between px-6 lg:justify-end">
					<span className="lg:hidden">
						<Logo />
					</span>
					<ThemeToggle />
				</header>
				<div className="flex flex-1 items-center justify-center px-5 pb-12">
					{children}
				</div>
			</div>
		</div>
	);
}

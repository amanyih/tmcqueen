"use client";

import { Keyboard, Menu, Trophy, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Sheet,
	SheetContent,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
} from "@/components/ui/sheet";
import { Logo } from "@/features/shared/components/Logo";
import { useTypingFocus } from "@/features/shared/store/preferences";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { DailyStreakButton } from "./daily-streak-button";
import { Notification } from "./notification";
import { ThemeToggle } from "./theme-toggle";
import { UserMenu } from "./user-menu";

const LINKS = [
	{ href: "/typing/practice", label: "Practice", icon: Keyboard },
	{ href: "/typing/race", label: "Race", icon: Users },
	{ href: "/leaderboard", label: "Leaderboard", icon: Trophy },
];

export function Navbar() {
	const { user, loading } = useAuth();
	const focusing = useTypingFocus((s) => s.active);
	const pathname = usePathname();
	const [menuOpen, setMenuOpen] = useState(false);
	const isActive = (href: string) =>
		pathname === href || pathname.startsWith(`${href}/`);

	return (
		<header
			className={cn(
				"sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-md transition-opacity duration-300 supports-[backdrop-filter]:bg-background/65",
				focusing && "pointer-events-none opacity-0",
			)}
		>
			<div className="container flex h-14 items-center gap-4">
				<div className="flex flex-1 items-center gap-1">
					<Sheet open={menuOpen} onOpenChange={setMenuOpen}>
						<SheetTrigger asChild>
							<Button
								variant="ghost"
								size="icon"
								className="-ml-2 md:hidden"
								aria-label="Open menu"
							>
								<Menu className="h-5 w-5" />
							</Button>
						</SheetTrigger>
						<SheetContent side="left" className="w-72 p-4">
							<SheetHeader className="px-2 text-left">
								<SheetTitle asChild>
									<span>
										<Logo />
									</span>
								</SheetTitle>
							</SheetHeader>
							<ul className="mt-6 space-y-0.5">
								{[...LINKS, { href: "/about", label: "About", icon: null }].map(
									({ href, label, icon: Icon }) => (
										<li key={href}>
											<Link
												href={href}
												onClick={() => setMenuOpen(false)}
												aria-current={isActive(href) ? "page" : undefined}
												className={cn(
													"flex items-center gap-3 rounded-md px-3 py-2.5 text-[15px] text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
													isActive(href) && "bg-accent text-foreground",
												)}
											>
												{Icon ? (
													<Icon className="h-4 w-4" />
												) : (
													<span className="w-4" />
												)}
												{label}
											</Link>
										</li>
									),
								)}
							</ul>
						</SheetContent>
					</Sheet>
					<Logo />
				</div>

				<nav aria-label="Main" className="hidden md:block">
					<ul className="flex items-center gap-1">
						{LINKS.map(({ href, label }) => {
							const active = isActive(href);
							return (
								<li key={href}>
									<Link
										href={href}
										data-tour={`nav-${label.toLowerCase()}`}
										aria-current={active ? "page" : undefined}
										className={cn(
											"relative flex h-9 items-center rounded-md px-3 text-sm text-muted-foreground transition-colors hover:text-foreground",
											active && "text-foreground",
										)}
									>
										{label}
										<span
											aria-hidden
											className={cn(
												"absolute inset-x-3 -bottom-[11px] h-px bg-primary transition-opacity",
												active ? "opacity-100" : "opacity-0",
											)}
										/>
									</Link>
								</li>
							);
						})}
					</ul>
				</nav>

				<div className="flex flex-1 items-center justify-end gap-1">
					<DailyStreakButton />
					<ThemeToggle />
					{user && <Notification />}
					{loading ? (
						<div className="ml-1 h-8 w-8" aria-hidden />
					) : user ? (
						<UserMenu user={user} />
					) : (
						<Button asChild size="sm" variant="outline" className="ml-1">
							<Link
								href={`/login?callbackURL=${encodeURIComponent(pathname || "/typing/practice")}`}
							>
								Sign in
							</Link>
						</Button>
					)}
				</div>
			</div>
		</header>
	);
}

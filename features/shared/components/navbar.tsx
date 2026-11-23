"use client";

import { Info, Keyboard, Menu, Trophy, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
	NavigationMenu,
	NavigationMenuItem,
	NavigationMenuLink,
	NavigationMenuList,
	navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu";
import {
	Sheet,
	SheetContent,
	SheetHeader,
	SheetTitle,
	SheetTrigger,
} from "@/components/ui/sheet";
import { Logo } from "@/features/shared/components/Logo";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { Notification } from "./notification";
import { ThemeToggle } from "./theme-toggle";
import { UserMenu } from "./user-menu";

const LINKS = [
	{ href: "/typing/practice", label: "Practice", icon: Keyboard },
	{ href: "/typing/race", label: "Race", icon: Users },
	{ href: "/leaderboard", label: "Leaderboard", icon: Trophy },
	{ href: "/about", label: "About", icon: Info },
];

export function Navbar() {
	const { user, loading } = useAuth();
	const pathname = usePathname();
	const [menuOpen, setMenuOpen] = useState(false);
	const isActive = (href: string) =>
		pathname === href || pathname.startsWith(`${href}/`);

	return (
		<nav className="border-b border-border bg-background">
			<div className="container mx-auto flex items-center justify-between gap-4 px-4 py-4">
				<div className="flex items-center gap-2">
					<Sheet open={menuOpen} onOpenChange={setMenuOpen}>
						<SheetTrigger asChild>
							<Button
								variant="ghost"
								size="icon"
								className="md:hidden"
								aria-label="Open menu"
							>
								<Menu className="h-5 w-5" />
							</Button>
						</SheetTrigger>
						<SheetContent side="left" className="w-64">
							<SheetHeader>
								<SheetTitle>Menu</SheetTitle>
							</SheetHeader>
							<ul className="mt-6 space-y-1">
								{LINKS.map(({ href, label, icon: Icon }) => (
									<li key={href}>
										<Link
											href={href}
											onClick={() => setMenuOpen(false)}
											aria-current={isActive(href) ? "page" : undefined}
											className={cn(
												"flex items-center gap-3 rounded-md px-3 py-2 font-medium hover:bg-muted",
												isActive(href) && "bg-muted text-primary",
											)}
										>
											<Icon className="h-5 w-5" />
											{label}
										</Link>
									</li>
								))}
							</ul>
						</SheetContent>
					</Sheet>
					<Logo />
				</div>

				<NavigationMenu className="hidden md:flex">
					<NavigationMenuList className="gap-x-2 text-lg font-medium lg:gap-x-6">
						{LINKS.map(({ href, label, icon: Icon }) => (
							<NavigationMenuItem key={href}>
								<NavigationMenuLink
									asChild
									active={isActive(href)}
									className={cn(
										navigationMenuTriggerStyle(),
										isActive(href) && "text-primary",
									)}
								>
									<Link
										href={href}
										aria-current={isActive(href) ? "page" : undefined}
									>
										<Icon className="mr-2 inline-block h-5 w-5" />
										{label}
									</Link>
								</NavigationMenuLink>
							</NavigationMenuItem>
						))}
					</NavigationMenuList>
				</NavigationMenu>

				<div className="flex items-center gap-2 sm:gap-4">
					<ThemeToggle />
					{user && <Notification />}
					{loading ? (
						<div className="h-10 w-10" aria-hidden />
					) : user ? (
						<UserMenu user={user} />
					) : (
						<Link
							href="/login"
							className="whitespace-nowrap rounded-md bg-primary px-3 py-2 font-semibold text-primary-foreground sm:px-4 transition-all duration-300 hover:bg-primary/90"
						>
							Sign In
						</Link>
					)}
				</div>
			</div>
		</nav>
	);
}

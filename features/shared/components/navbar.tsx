"use client";

import { Info, Keyboard, Trophy, User, Users } from "lucide-react";
import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
	NavigationMenu,
	NavigationMenuItem,
	NavigationMenuLink,
	NavigationMenuList,
	navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu";
import { Logo } from "@/features/shared/components";
import { useAuth } from "@/hooks/useAuth";
import { Notification } from "./notification";
import { ThemeToggle } from "./theme-toggle";

export function Navbar() {
	const { user } = useAuth();

	return (
		<nav className="bg-background border-b border-border ">
			<div className="container mx-auto flex justify-between items-center py-4">
				<Logo />

				<NavigationMenu>
					<NavigationMenuList className="flex gap-x-6 text-lg font-medium">
						<NavigationMenuItem>
							<Link href="/typing/practice" legacyBehavior passHref>
								<NavigationMenuLink className={navigationMenuTriggerStyle()}>
									<Keyboard className="inline-block mr-2 h-5 w-5" />
									Practice
								</NavigationMenuLink>
							</Link>
						</NavigationMenuItem>

						{user && (
							<NavigationMenuItem>
								<Link href="/typing/race" legacyBehavior passHref>
									<NavigationMenuLink className={navigationMenuTriggerStyle()}>
										<Users className="inline-block mr-2 h-5 w-5" />
										Race
									</NavigationMenuLink>
								</Link>
							</NavigationMenuItem>
						)}

						<NavigationMenuItem>
							<Link href="/leaderboard" legacyBehavior passHref>
								<NavigationMenuLink className={navigationMenuTriggerStyle()}>
									<Trophy className="inline-block mr-2 h-5 w-5" />
									Leaderboard
								</NavigationMenuLink>
							</Link>
						</NavigationMenuItem>

						<NavigationMenuItem>
							<Link href="/about" legacyBehavior passHref>
								<NavigationMenuLink className={navigationMenuTriggerStyle()}>
									<Info className="inline-block mr-2 h-5 w-5" />
									About
								</NavigationMenuLink>
							</Link>
						</NavigationMenuItem>
					</NavigationMenuList>
				</NavigationMenu>

				<div className="flex items-center gap-4">
					<ThemeToggle />
					<Notification />
					{user ? (
						<Link href="/profile" className="cursor-pointer">
							<Avatar>
								<AvatarImage src={user.image ?? undefined} alt={user.name} />
								<AvatarFallback>
									<User className="h-5 w-5 text-muted-foreground" />
								</AvatarFallback>
							</Avatar>
						</Link>
					) : (
						<Link href="/login">
							<button
								type="button"
								className="px-4 py-2 bg-primary text-primary-foreground font-semibold rounded-md hover:bg-primary/90 transition-all duration-300"
							>
								Sign In
							</button>
						</Link>
					)}
				</div>
			</div>
		</nav>
	);
}

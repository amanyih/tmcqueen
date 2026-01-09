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
import { authClient } from "@/lib/auth-client";
import { Notification } from "./notification";
import { ThemeToggle } from "./theme-toggle";

export function Navbar() {
	const { data: session } = authClient.useSession();
	const user = session?.user;

	return (
		<nav className="bg-background border-b border-border ">
			<div className="container mx-auto flex justify-between items-center py-4">
				<Logo />

				<NavigationMenu>
					<NavigationMenuList className="flex gap-x-6 text-lg font-medium">
						<NavigationMenuItem>
							<Link href="/typing/practice">
								{/* @next-codemod-error This Link previously used the now removed `legacyBehavior` prop, and has a child that might not be an anchor. The codemod bailed out of lifting the child props to the Link. Check that the child component does not render an anchor, and potentially move the props manually to Link. */}
								<NavigationMenuLink className={navigationMenuTriggerStyle()}>
									<Keyboard className="inline-block mr-2 h-5 w-5" />
									Practice
								</NavigationMenuLink>
							</Link>
						</NavigationMenuItem>

						{user && (
							<NavigationMenuItem>
								<Link href="/typing/race">
									{/* @next-codemod-error This Link previously used the now removed `legacyBehavior` prop, and has a child that might not be an anchor. The codemod bailed out of lifting the child props to the Link. Check that the child component does not render an anchor, and potentially move the props manually to Link. */}
									<NavigationMenuLink className={navigationMenuTriggerStyle()}>
										<Users className="inline-block mr-2 h-5 w-5" />
										Race
									</NavigationMenuLink>
								</Link>
							</NavigationMenuItem>
						)}

						<NavigationMenuItem>
							<Link href="/leaderboard">
								{/* @next-codemod-error This Link previously used the now removed `legacyBehavior` prop, and has a child that might not be an anchor. The codemod bailed out of lifting the child props to the Link. Check that the child component does not render an anchor, and potentially move the props manually to Link. */}
								<NavigationMenuLink className={navigationMenuTriggerStyle()}>
									<Trophy className="inline-block mr-2 h-5 w-5" />
									Leaderboard
								</NavigationMenuLink>
							</Link>
						</NavigationMenuItem>

						<NavigationMenuItem>
							<Link href="/about">
								{/* @next-codemod-error This Link previously used the now removed `legacyBehavior` prop, and has a child that might not be an anchor. The codemod bailed out of lifting the child props to the Link. Check that the child component does not render an anchor, and potentially move the props manually to Link. */}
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

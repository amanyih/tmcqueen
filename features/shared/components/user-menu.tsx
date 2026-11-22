"use client";

import { LogOut, Settings, User as UserIcon } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { clearApiToken } from "@/lib/api-client";
import { authClient } from "@/lib/auth-client";
import { useAuthStore } from "@/store";
import type { User } from "@/types";

export function getDisplayName(user: User) {
	return user.UserData?.displayName || user.displayName || user.email;
}

export function getAvatar(user: User) {
	return user.UserData?.avatar || user.avatar || undefined;
}

function initials(name: string) {
	return name
		.split(/[\s@._-]+/)
		.filter(Boolean)
		.slice(0, 2)
		.map((part) => part[0]?.toUpperCase())
		.join("");
}

export function UserMenu({ user }: { user: User }) {
	const router = useRouter();
	const logout = useAuthStore((state) => state.logout);
	const name = getDisplayName(user);

	const handleSignOut = async () => {
		const { error } = await authClient.signOut();
		if (error) {
			toast.error("Could not sign out", { description: error.message });
			return;
		}
		clearApiToken();
		logout();
		router.push("/");
		router.refresh();
	};

	return (
		<DropdownMenu>
			<DropdownMenuTrigger
				className="ml-1 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
				aria-label="Account menu"
			>
				<Avatar className="h-8 w-8 text-xs">
					<AvatarImage src={getAvatar(user)} alt={name} />
					<AvatarFallback>
						{initials(name) || (
							<UserIcon className="h-5 w-5 text-muted-foreground" />
						)}
					</AvatarFallback>
				</Avatar>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" className="w-56">
				<DropdownMenuLabel className="font-normal">
					<p className="text-sm font-medium truncate">{name}</p>
					<p className="text-xs text-muted-foreground truncate">
						{user.username ? `@${user.username}` : user.email}
					</p>
				</DropdownMenuLabel>
				<DropdownMenuSeparator />
				<DropdownMenuItem asChild>
					<Link href="/profile">
						<UserIcon className="mr-2 h-4 w-4" />
						Profile
					</Link>
				</DropdownMenuItem>
				<DropdownMenuItem asChild>
					<Link href="/settings">
						<Settings className="mr-2 h-4 w-4" />
						Settings
					</Link>
				</DropdownMenuItem>
				<DropdownMenuSeparator />
				<DropdownMenuItem onSelect={handleSignOut}>
					<LogOut className="mr-2 h-4 w-4" />
					Sign out
				</DropdownMenuItem>
			</DropdownMenuContent>
		</DropdownMenu>
	);
}

"use client";

import {
	Gauge,
	LogOut,
	MailWarning,
	MessageSquareWarning,
	Settings,
	User as UserIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuLabel,
	DropdownMenuSeparator,
	DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useAccount } from "@/features/account/use-account";
import { useResendVerification } from "@/features/account/verify";
import { useIsAdmin } from "@/features/admin/admin-shell";
import { useFeedback } from "@/features/feedback/feedback-dialog";
import { UserAvatar } from "@/features/shared/components/user-avatar";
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

export function UserMenu({ user }: { user: User }) {
	const router = useRouter();
	const logout = useAuthStore((state) => state.logout);
	const name = getDisplayName(user);
	const { ready, verified } = useAccount();
	const { resend, sending } = useResendVerification();
	const openFeedback = useFeedback((s) => s.show);
	const { admin: isAdmin } = useIsAdmin();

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
				aria-label={
					ready && !verified
						? "Account menu (email not verified)"
						: "Account menu"
				}
				data-tour="account"
			>
				<span className="relative block">
					<UserAvatar name={name} avatar={getAvatar(user)} />
					{ready && !verified && (
						<span
							className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-primary text-[10px] font-bold leading-none text-primary-foreground ring-2 ring-background"
							title="Email not verified"
						>
							!
						</span>
					)}
				</span>
			</DropdownMenuTrigger>
			<DropdownMenuContent align="end" className="w-56">
				<DropdownMenuLabel className="font-normal">
					<p className="text-sm font-medium truncate">{name}</p>
					<p className="text-xs text-muted-foreground truncate">
						{user.username ? `@${user.username}` : user.email}
					</p>
				</DropdownMenuLabel>
				<DropdownMenuSeparator />
				{ready && !verified && (
					<>
						<DropdownMenuItem onSelect={() => void resend()} disabled={sending}>
							<MailWarning className="mr-2 h-4 w-4 text-primary" />
							<span>
								Verify your email
								<span className="block text-xs text-muted-foreground">
									Rank on leaderboards · +100 XP
								</span>
							</span>
						</DropdownMenuItem>
						<DropdownMenuSeparator />
					</>
				)}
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
				{isAdmin && (
					<DropdownMenuItem asChild>
						<Link href="/admin">
							<Gauge className="mr-2 h-4 w-4" />
							Admin
						</Link>
					</DropdownMenuItem>
				)}
				<DropdownMenuItem onSelect={() => openFeedback()}>
					<MessageSquareWarning className="mr-2 h-4 w-4" />
					Report a bug or idea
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

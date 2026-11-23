"use client";

import { Pause, Play } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/features/shared/components/Logo";
import { ThemeToggle } from "@/features/shared/components/theme-toggle";
import { UserMenu } from "@/features/shared/components/user-menu";
import { useAuthStore } from "@/store";

export const LandingHeader = ({
	video,
	onToggleVideo,
}: {
	video: boolean;
	onToggleVideo: () => void;
}) => {
	const user = useAuthStore((s) => s.user);
	return (
		<header className="relative z-20 flex items-center justify-between px-4 py-5 sm:px-8 lg:px-12">
			<Logo />
			<nav className="flex items-center gap-1 text-sm sm:gap-2">
				<Link
					href="/typing/race"
					className="hidden rounded-md px-3 py-2 text-foreground/75 transition-colors hover:text-foreground sm:block"
				>
					Races
				</Link>
				<Link
					href="/leaderboard"
					className="hidden rounded-md px-3 py-2 text-foreground/75 transition-colors hover:text-foreground sm:block"
				>
					Leaderboard
				</Link>
				<ThemeToggle />
				<button
					type="button"
					onClick={onToggleVideo}
					aria-pressed={video}
					aria-label={
						video ? "Turn off background video" : "Turn on background video"
					}
					className="rounded-md p-2 text-foreground/70 transition-colors hover:bg-foreground/10 hover:text-foreground"
				>
					{video ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
				</button>
				{user ? (
					<UserMenu user={user} />
				) : (
					<Link
						href="/login"
						className="rounded-md border border-foreground/20 px-3.5 py-2 font-medium text-foreground transition-colors hover:border-foreground/50 hover:bg-foreground/10"
					>
						Sign in
					</Link>
				)}
			</nav>
		</header>
	);
};

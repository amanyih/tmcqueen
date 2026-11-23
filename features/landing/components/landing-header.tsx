"use client";

import Link from "next/link";
import { LogoMark } from "@/features/shared/components/Logo";
import { useAuthStore } from "@/store";

export const LandingHeader = () => {
	const signedIn = useAuthStore((s) => s.isAuthenticated);
	return (
		<header className="relative z-20 flex items-center justify-between px-4 py-5 sm:px-8 lg:px-12">
			<Link
				href="/"
				className="flex items-center gap-2.5"
				aria-label="Typing McQueen home"
			>
				<LogoMark className="h-8 w-8" />
				<span className="text-lg font-semibold tracking-tight">
					Typing McQueen
				</span>
			</Link>
			<nav className="flex items-center gap-1 text-sm sm:gap-2">
				<Link
					href="/leaderboard"
					className="hidden rounded-md px-3 py-2 text-white/75 transition-colors hover:text-white sm:block"
				>
					Leaderboard
				</Link>
				<Link
					href="/about"
					className="hidden rounded-md px-3 py-2 text-white/75 transition-colors hover:text-white sm:block"
				>
					About
				</Link>
				<Link
					href={signedIn ? "/profile" : "/login"}
					className="rounded-md border border-white/20 px-3.5 py-2 font-medium text-white transition-colors hover:border-white/50 hover:bg-white/10"
				>
					{signedIn ? "Your profile" : "Sign in"}
				</Link>
			</nav>
		</header>
	);
};

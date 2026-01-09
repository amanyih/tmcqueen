"use client";

import Link from "next/link";
import { CharacterSwap } from "./character-swap";

export const LandingHeader = () => {
	return (
		<header className="absolute top-0 left-0 w-full z-50 px-8 py-8 md:px-12 md:py-10 flex justify-between items-start">
			{/* Left: Empty (Removed Hamburger) */}
			<div className="flex-1" />

			{/* Center: Brand */}
			<div className="flex-1 flex justify-center pt-2">
				<Link href="/" className="group">
					<h1 className="text-xl md:text-2xl font-extralight tracking-[0.4em] uppercase whitespace-nowrap text-white mix-blend-difference">
						<CharacterSwap text="Typing McQueen" />
					</h1>
					<div className="h-[1px] w-0 bg-primary mx-auto mt-2 transition-all duration-500 group-hover:w-full opacity-0 group-hover:opacity-100" />
				</Link>
			</div>

			{/* Right: Navigation */}
			<div className="flex-1 flex justify-end">
				<nav className="flex items-center gap-6 md:gap-10">
					<Link
						href="/typing/leaderboard"
						className="text-[10px] uppercase tracking-[0.25em] font-medium text-white/60 hover:text-primary transition-colors duration-300"
					>
						Leaderboard
					</Link>
					<Link
						href="/about"
						className="text-[10px] uppercase tracking-[0.25em] font-medium text-white/60 hover:text-primary transition-colors duration-300"
					>
						Experience
					</Link>
				</nav>
			</div>
		</header>
	);
};

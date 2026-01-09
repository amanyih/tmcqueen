"use client";

import {
	DiscordLogoIcon,
	GitHubLogoIcon,
	TwitterLogoIcon,
} from "@radix-ui/react-icons";

export const LandingFooter = () => {
	return (
		<footer className="absolute bottom-8 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-4">
			<div className="flex gap-8 items-center">
				<a
					href="https://github.com"
					target="_blank"
					rel="noopener noreferrer"
					className="opacity-60 hover:opacity-100 transition-opacity duration-300 text-white hover:text-primary"
				>
					<GitHubLogoIcon className="w-5 h-5" />
				</a>
				<a
					href="https://twitter.com"
					target="_blank"
					rel="noopener noreferrer"
					className="opacity-60 hover:opacity-100 transition-opacity duration-300 text-white hover:text-primary"
				>
					<TwitterLogoIcon className="w-5 h-5" />
				</a>
				<a
					href="https://discord.com"
					target="_blank"
					rel="noopener noreferrer"
					className="opacity-60 hover:opacity-100 transition-opacity duration-300 text-white hover:text-primary"
				>
					<DiscordLogoIcon className="w-5 h-5" />
				</a>
			</div>
			<p className="text-[9px] text-white/30 uppercase tracking-[0.2em] font-medium">
				&copy; {new Date().getFullYear()} Typing McQueen
			</p>
		</footer>
	);
};

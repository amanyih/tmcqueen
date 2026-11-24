"use client";

import Link from "next/link";
import { FeedbackLink } from "@/features/feedback/feedback-dialog";
import { ThemeSwitcher } from "@/features/shared/components/theme-switcher";
import { useTypingFocus } from "@/features/shared/store/preferences";
import { cn } from "@/lib/utils";
import { LogoMark } from "./Logo";

const LINKS = [
	{ href: "/about", label: "About" },
	{ href: "/leaderboard", label: "Leaderboard" },
	{ href: "/typing/race", label: "Races" },
	{ href: "/privacy", label: "Privacy" },
	{ href: "/terms", label: "Terms" },
];

export const Footer = () => {
	const focusing = useTypingFocus((s) => s.active);
	return (
		<footer
			id="footer"
			className={cn(
				"mt-auto border-t border-border/70 transition-opacity duration-300",
				focusing && "pointer-events-none opacity-0",
			)}
		>
			<div className="container flex flex-col items-center gap-4 py-6 text-sm text-muted-foreground sm:flex-row sm:justify-between">
				<div className="flex items-center gap-2">
					<LogoMark className="h-5 w-5" />
					<span>&copy; {new Date().getFullYear()} Keys</span>
				</div>
				<nav aria-label="Footer">
					<ul className="flex items-center gap-5">
						{LINKS.map(({ href, label }) => (
							<li key={href}>
								<Link
									href={href}
									className="transition-colors hover:text-foreground"
								>
									{label}
								</Link>
							</li>
						))}
						<li>
							<FeedbackLink className="font-medium text-foreground transition-colors hover:text-primary">
								Report a bug or idea
							</FeedbackLink>
						</li>
					</ul>
				</nav>
				<ThemeSwitcher />
			</div>
		</footer>
	);
};

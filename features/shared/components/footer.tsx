"use client";
import { ThemeSwitcher } from "@/features/shared/components/theme-switcher";

export const Footer = () => {
	return (
		<footer id="footer" className="bg-background text-foreground mt-auto">
			<hr className="w-11/12 mx-auto border-secondary" />

			<section className="container py-4 flex flex-col md:flex-row items-center justify-between gap-4">
				<h3 className="text-sm text-muted-foreground text-center">
					&copy; {new Date().getFullYear()} Typing McQueen. All rights reserved.
				</h3>

				<ThemeSwitcher />
			</section>
		</footer>
	);
};

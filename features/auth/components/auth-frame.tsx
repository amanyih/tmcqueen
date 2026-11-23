import { BarChart3, Flag, Trophy } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { LogoMark } from "@/features/shared/components/Logo";
import { cn } from "@/lib/utils";

type Tab = { mode: "login" | "signup"; loginHref: string; signupHref: string };

const PERKS = [
	{ icon: BarChart3, label: "Lap reports" },
	{ icon: Flag, label: "Live races" },
	{ icon: Trophy, label: "50+ badges" },
];

/**
 * The sign-in surface: a "pit pass" ticket with a tab to switch between
 * signing in and creating an account.
 */
export function AuthFrame({
	title,
	description,
	tab,
	children,
}: {
	title: ReactNode;
	description?: ReactNode;
	tab?: Tab;
	children: ReactNode;
}) {
	return (
		<div className="w-full max-w-[440px] space-y-6 animate-fade-up">
			<div className="relative overflow-hidden rounded-3xl border bg-card shadow-2xl shadow-black/[0.07]">
				<div className="flex items-center justify-between border-b border-dashed bg-surface px-6 py-3.5">
					<span className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em]">
						<LogoMark className="h-5 w-5" /> Pit pass
					</span>
					<span
						aria-hidden
						className="h-5 w-24 bg-[repeating-linear-gradient(90deg,hsl(var(--foreground)/0.7)_0_2px,transparent_2px_4px,hsl(var(--foreground)/0.7)_4px_5px,transparent_5px_8px)] opacity-60"
					/>
				</div>
				{/* ticket notches */}
				<span
					aria-hidden
					className="absolute -left-2.5 top-[42px] h-5 w-5 rounded-full border bg-background"
				/>
				<span
					aria-hidden
					className="absolute -right-2.5 top-[42px] h-5 w-5 rounded-full border bg-background"
				/>

				<div className="space-y-6 p-6 sm:p-8">
					{tab && (
						<nav
							aria-label="Account"
							className="grid grid-cols-2 rounded-xl bg-muted p-1 text-sm"
						>
							{(
								[
									["login", "Sign in", tab.loginHref],
									["signup", "Create account", tab.signupHref],
								] as const
							).map(([mode, label, href]) => (
								<Link
									key={mode}
									href={href}
									aria-current={tab.mode === mode ? "page" : undefined}
									className={cn(
										"rounded-lg py-2 text-center transition-colors",
										tab.mode === mode
											? "bg-background font-medium text-foreground shadow-sm shadow-black/5"
											: "text-muted-foreground hover:text-foreground",
									)}
								>
									{label}
								</Link>
							))}
						</nav>
					)}
					<div className="space-y-1.5">
						<h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
						{description && (
							<p className="text-sm text-muted-foreground">{description}</p>
						)}
					</div>
					<div className="[&_input]:h-11 [&_input]:rounded-lg [&_label]:text-[13px]">
						{children}
					</div>
				</div>
			</div>
			<ul className="flex items-center justify-center gap-6 text-xs text-muted-foreground">
				{PERKS.map(({ icon: Icon, label }) => (
					<li key={label} className="flex items-center gap-1.5">
						<Icon className="h-3.5 w-3.5 text-primary" /> {label}
					</li>
				))}
			</ul>
		</div>
	);
}

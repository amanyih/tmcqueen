"use client";

import { useQuery } from "@tanstack/react-query";
import {
	Activity,
	Flag,
	Gauge,
	Inbox,
	Keyboard,
	Repeat,
	Server,
	ShieldCheck,
	TrendingUp,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Skeleton } from "@/components/ui/skeleton";
import { get } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store";

export const ADMIN_SECTIONS = [
	{ href: "/admin", label: "Overview", icon: Gauge },
	{ href: "/admin/retention", label: "Retention", icon: Repeat },
	{ href: "/admin/practice", label: "Practice", icon: Keyboard },
	{ href: "/admin/races", label: "Races", icon: Flag },
	{ href: "/admin/growth", label: "Growth", icon: TrendingUp },
	{ href: "/admin/system", label: "System", icon: Server },
	{ href: "/admin/feedback", label: "Feedback", icon: Inbox },
] as const;

/** Whether the signed-in account is an admin (drives the menu link too). */
export function useIsAdmin() {
	const signedIn = useAuthStore((s) => s.isAuthenticated);
	const q = useQuery({
		queryKey: ["admin", "access"],
		queryFn: () => get<{ admin: boolean }>("/admin/access"),
		enabled: signedIn,
		staleTime: 5 * 60_000,
		retry: false,
	});
	return { admin: q.data?.admin === true, loading: signedIn && q.isLoading };
}

/**
 * The admin area: sections on the left with what this area will never
 * show, the section on the right.
 */
export function AdminShell({ children }: { children: React.ReactNode }) {
	const pathname = usePathname();
	const authLoading = useAuthStore((s) => s.isLoading);
	const { admin, loading } = useIsAdmin();

	if (authLoading || loading) {
		return (
			<main className="container flex-grow py-8">
				<Skeleton className="h-64 w-full" />
			</main>
		);
	}
	if (!admin) {
		return (
			<main className="container flex-grow py-16 text-center">
				<h1 className="text-xl font-semibold">Admin</h1>
				<p className="mt-2 text-sm text-muted-foreground">
					This area is for admins (ADMIN_EMAILS on the server, with a confirmed
					address).{" "}
					<Link href="/" className="underline underline-offset-2">
						Back home
					</Link>
				</p>
			</main>
		);
	}

	return (
		<main className="container flex-grow py-6 md:py-8">
			<div className="grid gap-6 lg:grid-cols-[13rem_minmax(0,1fr)]">
				<aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
					<div>
						<p className="text-xs font-medium uppercase tracking-wider text-primary">
							Admin
						</p>
						<p className="text-sm text-muted-foreground">How Keys is doing</p>
					</div>
					<nav aria-label="Admin sections">
						<ul className="flex gap-1 overflow-x-auto lg:flex-col">
							{ADMIN_SECTIONS.map(({ href, label, icon: Icon }) => {
								const current =
									href === "/admin"
										? pathname === "/admin"
										: pathname.startsWith(href);
								return (
									<li key={href}>
										<Link
											href={href}
											aria-current={current ? "page" : undefined}
											className={cn(
												"flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-1.5 text-sm text-muted-foreground hover:bg-muted hover:text-foreground",
												current && "bg-muted font-medium text-foreground",
											)}
										>
											<Icon className="h-4 w-4" />
											{label}
										</Link>
									</li>
								);
							})}
						</ul>
					</nav>
					<section
						aria-label="What this area never shows"
						className="hidden rounded-xl border p-3 text-xs text-muted-foreground lg:block"
					>
						<p className="mb-1.5 flex items-center gap-1.5 font-medium text-foreground">
							<ShieldCheck className="h-3.5 w-3.5 text-success" />
							Never shown here
						</p>
						<ul className="list-disc space-y-1 pl-4">
							<li>Anyone's name, email or account</li>
							<li>What anyone typed or where</li>
							<li>Groups under five people (shown as &lt;5)</li>
						</ul>
						<p className="mt-2">
							Feedback shows only what senders chose to include.
						</p>
					</section>
					<p className="hidden items-center gap-1.5 text-[11px] text-subtle lg:flex">
						<Activity className="h-3 w-3" /> Numbers refresh every minute.
					</p>
				</aside>
				<div className="min-w-0 space-y-6">{children}</div>
			</div>
		</main>
	);
}

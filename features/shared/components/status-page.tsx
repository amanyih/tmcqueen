import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type StatusAction =
	| { label: string; href: string; primary?: boolean }
	| { label: string; onClick: () => void; primary?: boolean };

/**
 * A page that couldn't show what was asked for (missing page, error, a race
 * that's gone): what happened, in plain words, and where to go instead.
 */
export function StatusPage({
	code,
	title,
	children,
	actions,
}: {
	/** Short tag above the title, e.g. "404". */
	code: string;
	title: string;
	children?: React.ReactNode;
	actions: StatusAction[];
}) {
	return (
		<main className="flex flex-1 items-center justify-center px-4 py-16">
			<div className="w-full max-w-md">
				<p className="font-mono text-xs uppercase tracking-wider text-subtle">
					{code}
				</p>
				<h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
					{title}
				</h1>
				{children && (
					<div className="mt-3 text-sm leading-relaxed text-muted-foreground">
						{children}
					</div>
				)}
				<div className="mt-6 flex flex-wrap gap-2">
					{actions.map((action) => {
						const className = cn(
							buttonVariants({
								variant: action.primary ? "default" : "outline",
								size: "sm",
							}),
						);
						return "href" in action ? (
							<Link key={action.label} href={action.href} className={className}>
								{action.label}
							</Link>
						) : (
							<button
								key={action.label}
								type="button"
								onClick={action.onClick}
								className={className}
							>
								{action.label}
							</button>
						);
					})}
				</div>
			</div>
		</main>
	);
}

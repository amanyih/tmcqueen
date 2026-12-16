import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A titled block on profile pages. */
export function ProfileSection({
	title,
	children,
	className,
	action,
}: {
	title: string;
	/** A control shown at the right of the title. */
	action?: ReactNode;
	children: ReactNode;
	className?: string;
}) {
	return (
		<section
			aria-label={title}
			className={cn("space-y-4 rounded-2xl border bg-card p-5", className)}
		>
			<div className="flex flex-wrap items-center justify-between gap-2">
				<h2 className="text-sm font-semibold">{title}</h2>
				{action}
			</div>
			{children}
		</section>
	);
}

export const tabListClass =
	"h-auto gap-1 rounded-none border-b bg-transparent p-0 justify-start w-full";
export const tabClass =
	"relative rounded-none border-b-2 border-transparent bg-transparent px-3 pb-2.5 pt-1 text-sm text-muted-foreground shadow-none data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none";

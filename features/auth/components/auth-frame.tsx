import type { ReactNode } from "react";

/** Heading + body for the auth forms (no card: the page is the surface). */
export function AuthFrame({
	title,
	description,
	children,
}: {
	title: ReactNode;
	description?: ReactNode;
	children: ReactNode;
}) {
	return (
		<div className="w-full max-w-[380px] space-y-8 animate-fade-up">
			<div className="space-y-2">
				<h1 className="text-[28px] font-semibold leading-tight tracking-tight">
					{title}
				</h1>
				{description && (
					<p className="text-[15px] text-muted-foreground">{description}</p>
				)}
			</div>
			<div className="[&_input]:h-11 [&_label]:text-[13px]">{children}</div>
		</div>
	);
}

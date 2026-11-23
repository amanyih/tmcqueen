"use client";

import {
	CircleAlert,
	CircleCheck,
	Info,
	Loader2,
	TriangleAlert,
	X,
} from "lucide-react";
import { useTheme } from "next-themes";
import { Toaster as Sonner, type ToasterProps } from "sonner";

/**
 * Toasts in the site's own style: a compact card in the popover colors with
 * a round, color-coded icon, a thin accent bar, a clear title and a muted
 * one-line description. Bottom right, three at a time.
 */
const Toaster = ({ ...props }: ToasterProps) => {
	const { resolvedTheme = "system" } = useTheme();

	return (
		<Sonner
			theme={resolvedTheme as ToasterProps["theme"]}
			position="bottom-right"
			visibleToasts={3}
			gap={8}
			offset={20}
			closeButton
			icons={{
				success: <CircleCheck className="h-4 w-4" />,
				info: <Info className="h-4 w-4" />,
				warning: <TriangleAlert className="h-4 w-4" />,
				error: <CircleAlert className="h-4 w-4" />,
				loading: <Loader2 className="h-4 w-4 animate-spin" />,
				close: <X className="h-3.5 w-3.5" />,
			}}
			toastOptions={{
				unstyled: true,
				duration: 4000,
				classNames: {
					toast:
						"group relative flex w-[min(22rem,calc(100vw-2rem))] items-start font-sans gap-3 overflow-hidden rounded-xl border bg-popover/95 py-3 pl-4 pr-9 text-popover-foreground shadow-lg shadow-black/10 backdrop-blur-md before:absolute before:inset-y-2.5 before:left-0 before:w-[3px] before:rounded-r-full before:bg-border",
					icon: "mt-px flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground [&>svg]:h-4 [&>svg]:w-4",
					content: "flex min-w-0 flex-1 flex-col gap-0.5 pt-0.5",
					title: "text-sm font-medium leading-snug",
					description: "text-[13px] leading-snug text-muted-foreground",
					closeButton:
						"absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-md text-muted-foreground opacity-0 transition-opacity hover:bg-accent hover:text-foreground focus-visible:opacity-100 group-hover:opacity-100",
					actionButton:
						"mt-0.5 h-7 shrink-0 self-center rounded-md bg-primary px-2.5 text-xs font-medium text-primary-foreground hover:bg-primary/90",
					cancelButton:
						"mt-0.5 h-7 shrink-0 self-center rounded-md px-2.5 text-xs text-muted-foreground hover:bg-accent",
					// Round icon and the left accent bar take the type's color.
					success:
						"[&_[data-icon]]:bg-success/10 [&_[data-icon]]:text-success before:bg-success",
					error:
						"[&_[data-icon]]:bg-destructive/10 [&_[data-icon]]:text-destructive before:bg-destructive",
					warning:
						"[&_[data-icon]]:bg-gold/15 [&_[data-icon]]:text-gold before:bg-gold",
					info: "[&_[data-icon]]:bg-primary/10 [&_[data-icon]]:text-primary before:bg-primary",
				},
			}}
			{...props}
		/>
	);
};

export { Toaster };

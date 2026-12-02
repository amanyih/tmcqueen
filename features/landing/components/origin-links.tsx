import { Open_Sans, Roboto_Mono } from "next/font/google";
import type { CSSProperties } from "react";
import { ORIGINS } from "@/features/shared/components/external-link";
import { cn } from "@/lib/utils";

// Each site's own type, loaded only for its name.
const robotoMono = Roboto_Mono({
	subsets: ["latin"],
	weight: "500",
	display: "swap",
});
const openSans = Open_Sans({
	subsets: ["latin"],
	weight: "600",
	display: "swap",
});

/**
 * Each site in its own font and colour (taken from its own stylesheet:
 * Monkeytype's default yellow, keybr's slate, TypeRacer's blue). Where the
 * original is too faint on our light or dark background, the same hue is
 * darkened or lightened so the name stays readable. Hovering switches to
 * the theme's accent.
 */
const STYLES: Record<
	keyof typeof ORIGINS,
	{ className: string; light: string; dark: string }
> = {
	monkeytype: {
		className: robotoMono.className,
		light: "#8a6d00",
		dark: "#e2b714",
	},
	keybr: { className: openSans.className, light: "#3d475c", dark: "#a9b4cc" },
	typeracer: {
		className: "font-[Arial,Helvetica,sans-serif] font-semibold",
		light: "#005894",
		dark: "#4fb3e8",
	},
};

function OriginLink({ id }: { id: keyof typeof ORIGINS }) {
	const { name, href } = ORIGINS[id];
	const style = STYLES[id];
	return (
		<a
			href={href}
			target="_blank"
			rel="noopener noreferrer"
			style={
				{
					"--origin-light": style.light,
					"--origin-dark": style.dark,
				} as CSSProperties
			}
			className={cn(
				style.className,
				"rounded-sm text-[var(--origin-light)] underline decoration-[color-mix(in_srgb,currentColor_40%,transparent)] decoration-1 underline-offset-[3px] transition-colors hover:text-primary hover:decoration-primary focus-visible:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring dark:text-[var(--origin-dark)] dark:hover:text-primary",
			)}
		>
			{name}
			<span className="sr-only"> (opens in a new tab)</span>
		</a>
	);
}

/** "Based on Monkeytype, keybr and TypeRacer." */
export function OriginLinks() {
	return (
		<>
			Based on <OriginLink id="monkeytype" />, <OriginLink id="keybr" /> and{" "}
			<OriginLink id="typeracer" />.
		</>
	);
}

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { LogoMark } from "@/features/shared/components/Logo";

export const About = () => (
	<section
		id="about"
		className="relative overflow-hidden rounded-2xl border bg-card px-6 py-12 md:px-12 md:py-16"
	>
		<div
			aria-hidden
			className="pointer-events-none absolute -right-10 top-0 h-full w-56 -skew-x-12 bg-[repeating-linear-gradient(90deg,hsl(var(--primary)/0.10)_0_12px,transparent_12px_28px)]"
		/>
		<div className="relative max-w-2xl space-y-6">
			<LogoMark className="h-10 w-10" />
			<h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
				Typing, treated like a race.
			</h1>
			<p className="text-lg leading-relaxed text-muted-foreground">
				Typing McQueen helps you get faster and cleaner at the keyboard — in
				English or Amharic. Practice on your own with a detailed lap report
				after every test, then line up against friends in real-time races.
			</p>
			<div className="flex flex-wrap gap-3">
				<Button asChild size="lg">
					<Link href="/typing/practice">Start typing</Link>
				</Button>
				<Button asChild size="lg" variant="outline">
					<Link href="/typing/race">See open races</Link>
				</Button>
			</div>
		</div>
	</section>
);

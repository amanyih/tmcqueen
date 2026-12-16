"use client";

import Link from "next/link";
import { FeedbackLink } from "@/features/feedback/feedback-dialog";
import {
	CallToAction,
	HeroBackground,
	LandingHeader,
} from "@/features/landing/components";
import { LiveBento } from "@/features/landing/components/live-bento";
import { WinnersStrip } from "@/features/landing/components/winners-strip";
import { useDailyNudge } from "@/features/landing/hooks/use-daily-nudge";
import { useLandingVideo } from "@/features/landing/hooks/use-landing-video";
import { usePublicStats } from "@/features/landing/hooks/use-public-stats";
import { ThemeSwitcher } from "@/features/shared/components/theme-switcher";

/**
 * One screen, no scrolling (on desktop): hero on the left, live tiles on the
 * right, winners along the bottom.
 */
export default function LandingPage() {
	useDailyNudge();
	const video = useLandingVideo();
	const stats = usePublicStats();
	return (
		<main className="relative flex min-h-[100dvh] w-full flex-col overflow-x-hidden bg-background text-foreground selection:bg-primary selection:text-primary-foreground lg:h-[100dvh] lg:overflow-hidden">
			<HeroBackground video={video.on} />
			<LandingHeader video={video.on} onToggleVideo={video.toggle} />

			<div className="relative z-10 grid min-h-0 flex-1 gap-8 px-4 pb-4 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-center lg:gap-10 2xl:gap-16 lg:px-12">
				<CallToAction />
				<div className="min-h-0 lg:h-full lg:max-h-[38rem] lg:py-2 2xl:max-h-[46rem]">
					{stats.data ? (
						<LiveBento data={stats.data} />
					) : (
						<div className="h-full min-h-64 animate-pulse rounded-2xl bg-foreground/5" />
					)}
				</div>
			</div>

			<footer className="relative z-10 flex items-center gap-6 border-t border-foreground/10 px-4 py-3 sm:px-8 lg:px-12">
				<WinnersStrip />
				<div className="ml-auto shrink-0">
					<ThemeSwitcher />
				</div>
				<p className="shrink-0 text-xs text-foreground/65">
					&copy; {new Date().getFullYear()} Keys ·{" "}
					<Link href="/privacy" className="hover:text-foreground">
						Privacy
					</Link>{" "}
					·{" "}
					<Link href="/terms" className="hover:text-foreground">
						Terms
					</Link>{" "}
					·{" "}
					<FeedbackLink className="hover:text-foreground">
						Feedback
					</FeedbackLink>
				</p>
			</footer>
		</main>
	);
}

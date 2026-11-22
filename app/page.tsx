"use client";

import {
	CallToAction,
	HeroBackground,
	LandingFooter,
	LandingHeader,
} from "@/features/landing/components";
import { LiveBento } from "@/features/landing/components/live-bento";
import { useLandingVideo } from "@/features/landing/hooks/use-landing-video";

export default function LandingPage() {
	const video = useLandingVideo();
	return (
		<main className="dark relative flex min-h-screen w-full flex-col overflow-x-hidden bg-[#0b0a0a] text-white selection:bg-primary selection:text-primary-foreground">
			<HeroBackground video={video.on} />
			<LandingHeader video={video.on} onToggleVideo={video.toggle} />
			<div className="flex min-h-[70vh] flex-1 flex-col justify-center">
				<CallToAction />
			</div>
			<LiveBento />
			<div className="relative z-10 pb-8">
				<LandingFooter />
			</div>
		</main>
	);
}

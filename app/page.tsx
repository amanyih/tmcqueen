"use client";

import {
	CallToAction,
	HeroBackground,
	LandingFooter,
	LandingHeader,
	PodiumList,
	StatisticsList,
} from "@/features/landing/components";

export default function LandingPage() {
	return (
		<main className="dark relative flex min-h-screen w-full flex-col overflow-x-hidden bg-[#0b0a0a] text-white selection:bg-primary selection:text-primary-foreground lg:h-screen lg:overflow-hidden">
			<HeroBackground />
			<LandingHeader />
			<CallToAction />
			<div className="relative z-10 grid gap-4 px-4 pb-6 sm:px-8 lg:grid-cols-[1fr_auto_1fr] lg:items-end lg:px-12 lg:pb-10">
				<PodiumList />
				<LandingFooter />
				<StatisticsList />
			</div>
		</main>
	);
}

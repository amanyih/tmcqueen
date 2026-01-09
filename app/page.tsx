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
		<main className="relative h-screen w-full overflow-hidden bg-black text-white selection:bg-primary selection:text-white">
			<HeroBackground />

			<LandingHeader />

			<CallToAction />

			<PodiumList />

			<StatisticsList />

			<LandingFooter />
		</main>
	);
}

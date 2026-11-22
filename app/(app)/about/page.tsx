"use client";

import {
	About,
	FAQ,
	Features,
	HowItWorks,
} from "@/features/landing/components";
import { Credits } from "@/features/landing/components/credits";

const AboutPage = () => {
	return (
		<main className="container max-w-4xl space-y-14 py-10">
			<About />
			<Features />
			<HowItWorks />
			<FAQ />
			<Credits />
		</main>
	);
};

export default AboutPage;

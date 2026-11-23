"use client";

import {
	About,
	FAQ,
	Features,
	HowItWorks,
} from "@/features/landing/components";

const AboutPage = () => {
	return (
		<main className="container max-w-4xl space-y-14 py-10">
			<About />
			<Features />
			<HowItWorks />
			<FAQ />
		</main>
	);
};

export default AboutPage;

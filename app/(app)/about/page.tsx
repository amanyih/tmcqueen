"use client";

import {
	About,
	FAQ,
	Features,
	HowItWorks,
} from "@/features/landing/components";

const AboutPage = () => {
	return (
		<main className="container mx-auto py-12 px-4 lg:px-8 space-y-12">
			<About />
			<Features />
			<HowItWorks />
			<FAQ />
		</main>
	);
};

export default AboutPage;

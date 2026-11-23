"use client";

import { motion } from "framer-motion";
import { usePublicStats } from "../hooks/use-public-stats";
import { CountUp } from "./count-up";

export const StatisticsList = () => {
	const { data } = usePublicStats();
	if (!data) return <div />;
	const stats = [
		{ label: "Racers", value: data.racers, suffix: "" },
		{ label: "Top speed", value: Math.round(data.topWpm), suffix: " wpm" },
		{ label: "Tests typed", value: data.testsCompleted, suffix: "" },
	];

	return (
		<motion.section
			initial={{ opacity: 0, y: 16 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ delay: 0.9, duration: 0.8 }}
			className="grid w-full max-w-md grid-cols-3 gap-4 justify-self-end rounded-2xl border border-white/10 bg-black/45 p-5 backdrop-blur-md"
			aria-label="Site statistics"
		>
			{stats.map((stat) => (
				<div key={stat.label}>
					<p className="text-xs uppercase tracking-wider text-white/60">
						{stat.label}
					</p>
					<p className="mt-1 font-mono text-2xl text-white">
						<CountUp to={stat.value} decimals={0} suffix={stat.suffix} />
					</p>
				</div>
			))}
		</motion.section>
	);
};

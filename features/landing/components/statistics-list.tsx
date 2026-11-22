"use client";

import { motion } from "framer-motion";
import { usePublicStats } from "../hooks/use-public-stats";
import { CountUp } from "./count-up";

export const StatisticsList = () => {
	const { data } = usePublicStats();
	if (!data) return null;
	const STATS = [
		{ label: "Racers", value: data.racers, suffix: "", decimals: 0 },
		{
			label: "Top Velocity",
			value: Math.round(data.topWpm),
			suffix: " WPM",
			decimals: 0,
		},
		{
			label: "Tests Typed",
			value: data.testsCompleted,
			suffix: "",
			decimals: 0,
		},
	];

	return (
		<div className="absolute bottom-16 right-10 md:bottom-20 md:right-20 z-10 hidden lg:block">
			<div className="flex flex-col gap-14 text-right">
				{STATS.map((stat, i) => (
					<motion.div
						key={stat.label}
						initial={{ opacity: 0, x: 50 }}
						animate={{ opacity: 1, x: 0 }}
						transition={{
							delay: 1.2 + i * 0.15,
							duration: 1.2,
							ease: [0.22, 1, 0.36, 1],
						}}
						className="group cursor-default"
					>
						<p className="text-[9px] uppercase tracking-[0.4em] text-white/60 mb-2 font-medium group-hover:text-primary transition-colors duration-500 drop-shadow-sm">
							{stat.label}
						</p>
						<div className="text-6xl xl:text-8xl font-thin tracking-tighter leading-none text-white group-hover:text-white transition-colors duration-500 drop-shadow-md">
							<CountUp
								to={stat.value}
								decimals={stat.decimals}
								suffix={stat.suffix}
							/>
						</div>
					</motion.div>
				))}
			</div>
		</div>
	);
};

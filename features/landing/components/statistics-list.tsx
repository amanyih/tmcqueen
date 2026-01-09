"use client";

import { motion } from "framer-motion";
import { CountUp } from "./count-up";

const STATS = [
	{ label: "Active Racers", value: 824, suffix: "" },
	{ label: "Top Velocity", value: 248, suffix: " WPM" },
	{ label: "World Grid", value: 1.2, suffix: "M+", decimals: 1 },
];

export const StatisticsList = () => {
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

"use client";

import { motion } from "framer-motion";

const TOP_RACERS = [
	{ rank: "01", name: "SpeedDemon", wpm: 242 },
	{ rank: "02", name: "DriftKing", wpm: 238 },
	{ rank: "03", name: "ShiftMaster", wpm: 235 },
];

export const PodiumList = () => {
	return (
		<div className="absolute bottom-16 left-10 md:bottom-20 md:left-20 z-10 hidden lg:block">
			<div className="flex flex-col gap-8 text-left">
				<motion.div
					initial={{ opacity: 0, x: -30 }}
					animate={{ opacity: 1, x: 0 }}
					transition={{ delay: 1, duration: 1 }}
				>
					<h3 className="text-[9px] uppercase tracking-[0.4em] text-white/60 mb-6 font-medium flex items-center gap-3">
						<div className="w-6 h-[1px] bg-primary" />
						Podium
					</h3>
					<div className="flex flex-col gap-6">
						{TOP_RACERS.map((racer, i) => (
							<motion.div
								key={racer.rank}
								initial={{ opacity: 0, x: -20 }}
								animate={{ opacity: 1, x: 0 }}
								transition={{
									delay: 1.2 + i * 0.15,
									duration: 1,
									ease: [0.22, 1, 0.36, 1],
								}}
								className="group flex items-center gap-4 cursor-default"
							>
								<span className="text-3xl font-black text-white/30 group-hover:text-primary transition-colors duration-500 italic drop-shadow-sm">
									{racer.rank}
								</span>
								<div className="flex flex-col justify-center">
									<span className="text-[10px] font-bold tracking-[0.25em] text-white group-hover:text-white transition-colors uppercase drop-shadow-md">
										{racer.name}
									</span>
									<span className="text-[9px] text-white/60 tracking-wider group-hover:text-primary transition-colors mt-1 drop-shadow-sm">
										{racer.wpm}{" "}
										<span className="text-[8px] opacity-70">WPM</span>
									</span>
								</div>
							</motion.div>
						))}
					</div>
				</motion.div>
			</div>
		</div>
	);
};

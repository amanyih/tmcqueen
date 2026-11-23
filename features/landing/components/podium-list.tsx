"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { usePublicStats } from "../hooks/use-public-stats";

const tone = ["text-gold", "text-silver", "text-bronze"];

export const PodiumList = () => {
	const { data } = usePublicStats();
	if (!data) return <div />;

	return (
		<motion.section
			initial={{ opacity: 0, y: 16 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ delay: 0.8, duration: 0.8 }}
			className="w-full max-w-sm rounded-2xl border border-white/10 bg-black/45 p-5 backdrop-blur-md"
			aria-label="Fastest typists"
		>
			<h2 className="mb-3 text-xs font-medium uppercase tracking-wider text-white/60">
				Fastest typists
			</h2>
			{data.podium.length === 0 ? (
				<Link
					href="/typing/practice"
					className="text-sm text-white/80 hover:text-white"
				>
					The podium is empty — be the first →
				</Link>
			) : (
				<ol className="space-y-2.5">
					{data.podium.map((racer, i) => (
						<li key={racer.userId} className="flex items-center gap-3">
							<span className={`w-5 font-mono text-sm ${tone[i]}`}>
								{i + 1}
							</span>
							<Link
								href={`/u/${racer.username || racer.userId}`}
								className="flex-1 truncate text-[15px] font-medium text-white hover:underline"
							>
								{racer.displayName}
							</Link>
							<span className="font-mono text-sm text-white/80">
								{Math.round(racer.wpm)}
								<span className="ml-1 text-xs text-white/50">wpm</span>
							</span>
						</li>
					))}
				</ol>
			)}
		</motion.section>
	);
};

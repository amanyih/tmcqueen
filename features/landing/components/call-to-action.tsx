"use client";

import { motion } from "framer-motion";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const CallToAction = () => {
	return (
		<section className="relative z-10 w-full h-full flex flex-col items-center justify-center gap-10 translate-y-4">
			{/* Action Verb */}
			<motion.div
				initial={{ opacity: 0, y: 20 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ delay: 0.5, duration: 1 }}
				className="flex items-center gap-4 opacity-80"
			>
				<div className="h-[1px] w-8 bg-primary/60" />
				<span className="text-[11px] font-black uppercase tracking-[0.6em] text-white/90 drop-shadow-[0_0_10px_rgba(255,255,255,0.5)]">
					TYPE
				</span>
				<div className="h-[1px] w-8 bg-primary/60" />
			</motion.div>

			{/* Buttons */}
			<motion.div
				initial={{ opacity: 0, scale: 0.95 }}
				animate={{ opacity: 1, scale: 1 }}
				transition={{ delay: 0.8, duration: 0.8 }}
				className="flex flex-col sm:flex-row gap-6"
			>
				{/* Practice: Ghost Button */}
				<Button
					asChild
					variant="outline"
					className="h-16 w-52 rounded-none border border-white/20 bg-transparent text-white hover:bg-white hover:text-black hover:border-white transition-all duration-500 uppercase tracking-[0.3em] font-light text-[10px]"
				>
					<Link href="/typing/practice">Practice</Link>
				</Button>

				{/* Race: Primary Theme Button */}
				<Button
					asChild
					className="h-16 w-52 rounded-none bg-primary text-white border border-primary hover:bg-white hover:text-primary hover:border-white transition-all duration-500 uppercase tracking-[0.3em] font-bold text-[10px] shadow-[0_0_30px_-10px_rgba(220,38,38,0.6)]"
				>
					<Link href="/typing/race">To The Race</Link>
				</Button>
			</motion.div>
		</section>
	);
};

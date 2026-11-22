"use client";

import { motion } from "framer-motion";
import { ArrowRight, Flag } from "lucide-react";
import Link from "next/link";

export const CallToAction = () => {
	return (
		<section className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 py-16 text-center sm:px-8">
			<motion.p
				initial={{ opacity: 0, y: 12 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ delay: 0.2, duration: 0.7 }}
				className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-sm text-white/80 backdrop-blur"
			>
				<span className="h-1.5 w-1.5 rounded-full bg-primary" />
				English and Amharic · no sign-up needed
			</motion.p>
			<motion.h1
				initial={{ opacity: 0, y: 16 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ delay: 0.3, duration: 0.8 }}
				className="max-w-3xl text-5xl font-semibold leading-[1.05] tracking-tight drop-shadow-[0_2px_20px_rgba(0,0,0,0.5)] sm:text-6xl lg:text-7xl"
			>
				Type fast.
				<br />
				<span className="text-primary">Race your friends.</span>
			</motion.h1>
			<motion.p
				initial={{ opacity: 0, y: 16 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ delay: 0.45, duration: 0.8 }}
				className="mt-5 max-w-xl text-lg text-white/75"
			>
				Warm up with a timed lap, see exactly where you lose speed, then line up
				against friends in real time.
			</motion.p>
			<motion.div
				initial={{ opacity: 0, y: 16 }}
				animate={{ opacity: 1, y: 0 }}
				transition={{ delay: 0.6, duration: 0.8 }}
				className="mt-9 flex flex-col gap-3 sm:flex-row"
			>
				<Link
					href="/typing/practice"
					className="group inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-primary px-7 text-base font-semibold text-primary-foreground shadow-[0_10px_40px_-10px_hsl(var(--primary)/0.8)] transition-transform hover:-translate-y-0.5"
				>
					Start typing
					<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
				</Link>
				<Link
					href="/typing/race"
					className="inline-flex h-12 items-center justify-center gap-2 rounded-lg border border-white/25 bg-white/5 px-7 text-base font-medium text-white backdrop-blur transition-colors hover:border-white/50 hover:bg-white/10"
				>
					<Flag className="h-4 w-4" />
					Race friends
				</Link>
			</motion.div>
		</section>
	);
};

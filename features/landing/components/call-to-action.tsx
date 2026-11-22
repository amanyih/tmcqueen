"use client";

import { motion } from "framer-motion";
import { ArrowRight, Flag } from "lucide-react";
import Link from "next/link";
import { LogoMark } from "@/features/shared/components/Logo";

/** The giant KEYS wordmark (the K is the keycap) and the two ways in. */
export const CallToAction = () => (
	<section className="relative z-10 flex flex-col items-center px-4 pb-14 pt-6 text-center sm:px-8">
		<motion.h1
			initial={{ opacity: 0, y: 24 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }}
			className="flex items-center font-semibold leading-none tracking-[-0.06em] text-white [font-size:clamp(5.5rem,18vw,15rem)]"
			aria-label="Keys"
		>
			<LogoMark className="mr-[0.04em] h-[0.86em] w-[0.86em] drop-shadow-[0_18px_40px_hsl(var(--primary)/0.55)]" />
			<span aria-hidden>EYS</span>
		</motion.h1>
		<motion.p
			initial={{ opacity: 0, y: 16 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ delay: 0.25, duration: 0.7 }}
			className="mt-4 max-w-xl text-lg text-white/75 sm:text-xl"
		>
			Type fast. See exactly where you lose speed. Then race your friends live
			in <span className="font-medium text-white">Typing McQueen</span>.
		</motion.p>
		<motion.div
			initial={{ opacity: 0, y: 16 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ delay: 0.4, duration: 0.7 }}
			className="mt-8 flex flex-col gap-3 sm:flex-row"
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

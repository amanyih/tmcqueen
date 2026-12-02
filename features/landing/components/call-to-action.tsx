"use client";

import { motion } from "framer-motion";
import { ArrowRight, Flag } from "lucide-react";
import Link from "next/link";
import {
	ExternalLink,
	ORIGINS,
} from "@/features/shared/components/external-link";
import { LogoMark } from "@/features/shared/components/Logo";

/**
 * The giant KEYS wordmark (the K is the keycap), the two ways in, and the
 * sites it's based on.
 */
export const CallToAction = () => (
	<section className="flex flex-col items-center text-center lg:items-start lg:text-left">
		<motion.h1
			initial={{ opacity: 0, y: 24 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ duration: 0.8, ease: [0.2, 0.8, 0.2, 1] }}
			className="-ml-[0.04em] flex items-center font-semibold leading-none tracking-[-0.06em] text-foreground [font-size:clamp(4.5rem,13vw,8rem)] lg:[font-size:clamp(6rem,13.5vw,19rem)]"
			aria-label="Keys"
		>
			<LogoMark className="mr-[0.04em] h-[0.86em] w-[0.86em] drop-shadow-[0_18px_40px_hsl(var(--primary)/0.55)]" />
			<span aria-hidden>EYS</span>
		</motion.h1>
		<motion.p
			initial={{ opacity: 0, y: 16 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ delay: 0.25, duration: 0.7 }}
			className="mt-5 max-w-xl text-base text-foreground/75 lg:text-lg xl:text-xl 2xl:max-w-2xl 2xl:text-2xl"
		>
			Type fast. See exactly where you lose speed. Then race your friends live
			in <span className="font-medium text-foreground">Typing McQueen</span>.
		</motion.p>
		<motion.div
			initial={{ opacity: 0, y: 16 }}
			animate={{ opacity: 1, y: 0 }}
			transition={{ delay: 0.4, duration: 0.7 }}
			className="mt-8 flex flex-col gap-3 sm:flex-row 2xl:mt-10"
		>
			<Link
				href="/typing/practice"
				className="group inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-primary px-7 text-base font-semibold xl:h-14 xl:px-8 xl:text-lg text-primary-foreground shadow-[0_10px_40px_-10px_hsl(var(--primary)/0.8)] transition-transform hover:-translate-y-0.5"
			>
				Hit the keys
				<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
			</Link>
			<Link
				href="/typing/race"
				className="inline-flex h-12 items-center justify-center gap-2 rounded-lg border border-foreground/25 xl:h-14 xl:px-8 xl:text-lg bg-foreground/5 px-7 text-base font-medium text-foreground backdrop-blur transition-colors hover:border-foreground/50 hover:bg-foreground/10"
			>
				<Flag className="h-4 w-4" />
				Race friends
			</Link>
		</motion.div>
		<motion.p
			initial={{ opacity: 0 }}
			animate={{ opacity: 1 }}
			transition={{ delay: 0.6, duration: 0.7 }}
			className="mt-6 text-sm text-foreground/65 2xl:mt-8 2xl:text-base"
		>
			Based on{" "}
			<ExternalLink href={ORIGINS.monkeytype.href}>
				{ORIGINS.monkeytype.name}
			</ExternalLink>
			,{" "}
			<ExternalLink href={ORIGINS.keybr.href}>
				{ORIGINS.keybr.name}
			</ExternalLink>{" "}
			and{" "}
			<ExternalLink href={ORIGINS.typeracer.href}>
				{ORIGINS.typeracer.name}
			</ExternalLink>
			.
		</motion.p>
	</section>
);

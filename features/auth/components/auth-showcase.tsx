"use client";

import { useEffect, useState } from "react";
import { usePublicStats } from "@/features/landing/hooks/use-public-stats";
import { Logo } from "@/features/shared/components/Logo";

const LINE = "the quick brown fox jumps over the lazy dog";

/** Types LINE out, pauses, clears and repeats. */
function useTypewriter() {
	const [count, setCount] = useState(0);
	useEffect(() => {
		const done = count >= LINE.length;
		const id = setTimeout(
			() => setCount((c) => (c >= LINE.length ? 0 : c + 1)),
			done ? 1800 : 55 + Math.random() * 90,
		);
		return () => clearTimeout(id);
	}, [count]);
	return count;
}

const LANES = [
	{ name: "you", duration: "6.2s", delay: "0s", you: true },
	{ name: "@sally", duration: "5.6s", delay: "-1.2s" },
	{ name: "@doc", duration: "7.4s", delay: "-3s" },
];

/** The dark brand panel beside the sign-in forms. */
export function AuthShowcase() {
	const typed = useTypewriter();
	const stats = usePublicStats();

	return (
		<aside className="dark relative hidden overflow-hidden bg-[#0d0c0c] p-10 text-white lg:flex lg:flex-col">
			<div
				aria-hidden
				className="pointer-events-none absolute -right-24 -top-10 h-[140%] w-72 -skew-x-[14deg] bg-[repeating-linear-gradient(90deg,hsl(var(--primary)/0.22)_0_14px,transparent_14px_34px)]"
			/>
			<div
				aria-hidden
				className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.035)_1px,transparent_1px)] bg-[size:48px_48px]"
			/>

			<div className="relative">
				<Logo className="[&_span]:text-white" />
			</div>

			<div className="relative my-auto max-w-md space-y-10">
				<h2 className="text-4xl font-semibold leading-tight tracking-tight">
					Every keystroke
					<br />
					<span className="text-primary">counts on the clock.</span>
				</h2>

				<div className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] p-5 backdrop-blur">
					<p className="text-xs uppercase tracking-wider text-white/50">
						Live practice race
					</p>
					<ul className="space-y-3" aria-hidden>
						{LANES.map((lane) => (
							<li
								key={lane.name}
								className="grid grid-cols-[3.5rem_1fr] items-center gap-3"
							>
								<span
									className={
										lane.you ? "text-sm text-white" : "text-sm text-white/50"
									}
								>
									{lane.name}
								</span>
								<span className="relative h-4">
									<span className="absolute inset-x-0 top-1/2 h-px bg-white/15" />
									<span
										className={`absolute top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full animate-lap ${lane.you ? "bg-primary shadow-[0_0_12px_hsl(var(--primary))]" : "bg-white/60"}`}
										style={{
											animationDuration: lane.duration,
											animationDelay: lane.delay,
										}}
									/>
								</span>
							</li>
						))}
					</ul>
					<p className="border-t border-white/10 pt-4 text-lg leading-relaxed">
						<span className="text-white">{LINE.slice(0, typed)}</span>
						<span className="animate-blink ml-px inline-block h-5 w-[2px] translate-y-1 rounded bg-primary" />
						<span className="text-white/30">{LINE.slice(typed)}</span>
					</p>
				</div>
			</div>

			<p className="relative text-sm text-white/50">
				{stats.data
					? `${stats.data.racers.toLocaleString()} racers · ${stats.data.testsCompleted.toLocaleString()} tests typed · English and Amharic`
					: "Practice in English and Amharic, then race friends."}
			</p>
		</aside>
	);
}

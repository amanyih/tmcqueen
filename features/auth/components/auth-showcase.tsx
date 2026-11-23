"use client";

import { Flag } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { usePublicStats } from "@/features/landing/hooks/use-public-stats";
import { Logo } from "@/features/shared/components/Logo";

const RACERS = [
	{ id: "you", label: "you", base: 1.0 },
	{ id: "sally", label: "@sally", base: 1.08 },
	{ id: "doc", label: "@doc", base: 0.9 },
	{ id: "ramone", label: "@ramone", base: 0.97 },
];

type Lane = { id: string; label: string; pos: number; speed: number };

const fresh = (random = true): Lane[] =>
	RACERS.map((r) => ({
		id: r.id,
		label: r.label,
		pos: 0,
		speed: r.base * (random ? 0.85 + Math.random() * 0.3 : 1),
	}));

/** A looping simulated race: speeds wobble, someone wins, it restarts. */
function useGhostRace() {
	// Deterministic first render (server and client agree), random after.
	const [lanes, setLanes] = useState<Lane[]>(() => fresh(false));
	const [winner, setWinner] = useState<string | null>(null);
	const frame = useRef<number>(0);

	useEffect(() => {
		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
		let last = performance.now();
		let pausedUntil = 0;
		const tick = (now: number) => {
			const dt = Math.min(0.05, (now - last) / 1000);
			last = now;
			if (now < pausedUntil) {
				frame.current = requestAnimationFrame(tick);
				return;
			}
			setLanes((current) => {
				if (current.some((l) => l.pos >= 100)) {
					pausedUntil = now + 1600;
					setTimeout(() => setWinner(null), 1500);
					return fresh();
				}
				const next = current.map((l) => ({
					...l,
					speed: Math.max(
						0.6,
						Math.min(1.4, l.speed + (Math.random() - 0.5) * 0.08),
					),
					pos: Math.min(100, l.pos + l.speed * dt * 14),
				}));
				const done = next.find((l) => l.pos >= 100);
				if (done) setWinner(done.label);
				return next;
			});
			frame.current = requestAnimationFrame(tick);
		};
		frame.current = requestAnimationFrame(tick);
		return () => cancelAnimationFrame(frame.current);
	}, []);

	return { lanes, winner };
}

const LINE = "every keystroke counts when the lights go out";

function useTypewriter() {
	const [count, setCount] = useState(0);
	useEffect(() => {
		const id = setTimeout(
			() => setCount((c) => (c >= LINE.length ? 0 : c + 1)),
			count >= LINE.length ? 1800 : 50 + Math.random() * 90,
		);
		return () => clearTimeout(id);
	}, [count]);
	return count;
}

/** The dark brand panel beside the sign-in forms. */
export function AuthShowcase() {
	const { lanes, winner } = useGhostRace();
	const typed = useTypewriter();
	const stats = usePublicStats();
	const ranked = [...lanes].sort((a, b) => b.pos - a.pos).map((l) => l.id);

	return (
		<aside className="dark relative hidden overflow-hidden bg-[#0c0b0b] text-white lg:flex lg:flex-col">
			<div
				aria-hidden
				className="pointer-events-none absolute inset-0 animate-speed-lines opacity-50 [background-image:repeating-linear-gradient(90deg,transparent_0_60px,hsl(var(--primary)/0.12)_60px_62px,transparent_62px_130px)]"
			/>
			<div
				aria-hidden
				className="pointer-events-none absolute inset-0 bg-[radial-gradient(50rem_30rem_at_0%_100%,hsl(var(--primary)/0.30),transparent_60%)]"
			/>

			<div className="relative flex flex-1 flex-col gap-10 p-10 xl:p-14">
				<Logo className="[&_span]:text-white" />

				<h2 className="max-w-xl text-5xl font-semibold leading-[1.02] tracking-tight xl:text-6xl">
					Your fingers,
					<br />
					<span className="text-primary">on the grid.</span>
				</h2>

				<div
					className="max-w-2xl space-y-5 rounded-3xl border border-white/10 bg-white/[0.04] p-6 backdrop-blur"
					aria-hidden
				>
					<div className="flex items-center justify-between text-xs uppercase tracking-wider text-white/50">
						<span className="flex items-center gap-2">
							<span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
							Live practice race
						</span>
						<span className="h-4 font-medium normal-case tracking-normal text-white">
							{winner && (
								<span className="flex items-center gap-1.5 animate-pop-in">
									<Flag className="h-3.5 w-3.5 text-primary" /> {winner} wins
								</span>
							)}
						</span>
					</div>
					<ul className="space-y-4">
						{lanes.map((lane) => {
							const place = ranked.indexOf(lane.id) + 1;
							const you = lane.id === "you";
							return (
								<li
									key={lane.id}
									className="grid grid-cols-[1.5rem_4.5rem_1fr_3.5rem] items-center gap-3"
								>
									<span className="font-mono text-xs text-white/40">
										P{place}
									</span>
									<span
										className={
											you ? "text-sm text-white" : "text-sm text-white/55"
										}
									>
										{lane.label}
									</span>
									<span className="relative h-8">
										<span className="absolute inset-x-0 top-1/2 h-px bg-[repeating-linear-gradient(90deg,rgba(255,255,255,0.2)_0_6px,transparent_6px_12px)]" />
										<span
											className={`absolute top-1/2 h-[2px] -translate-y-1/2 rounded-full ${you ? "bg-primary" : "bg-white/40"}`}
											style={{ width: `${lane.pos}%` }}
										/>
										<span
											className={`absolute top-1/2 flex h-7 w-7 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full text-[10px] font-semibold ${you ? "bg-primary text-primary-foreground shadow-[0_0_18px_hsl(var(--primary)/0.8)]" : "bg-white/15 text-white"}`}
											style={{ left: `${lane.pos}%` }}
										>
											{lane.label.replace("@", "").slice(0, 2).toUpperCase()}
										</span>
										<span className="absolute -right-1 top-1/2 h-5 w-2 -translate-y-1/2 bg-[repeating-linear-gradient(180deg,#fff_0_4px,#000_4px_8px)] opacity-60" />
									</span>
									<span className="text-right font-mono text-sm tabular-nums text-white/80">
										{Math.round(lane.speed * 72)}
										<span className="ml-0.5 text-[10px] text-white/40">
											wpm
										</span>
									</span>
								</li>
							);
						})}
					</ul>
					<p className="border-t border-white/10 pt-5 text-xl leading-relaxed">
						<span className="text-white">{LINE.slice(0, typed)}</span>
						<span className="animate-blink ml-px inline-block h-6 w-[3px] translate-y-1 rounded bg-primary" />
						<span className="text-white/25">{LINE.slice(typed)}</span>
					</p>
				</div>

				<dl className="mt-auto grid max-w-2xl grid-cols-3 gap-4">
					{[
						["Racers", stats.data?.racers],
						["Tests typed", stats.data?.testsCompleted],
						[
							"Top speed",
							stats.data ? `${Math.round(stats.data.topWpm)} wpm` : undefined,
						],
					].map(([label, value]) => (
						<div
							key={label as string}
							className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3"
						>
							<dt className="text-xs uppercase tracking-wider text-white/45">
								{label}
							</dt>
							<dd className="mt-1 font-mono text-2xl text-white">
								{typeof value === "number"
									? value.toLocaleString()
									: (value ?? "–")}
							</dd>
						</div>
					))}
				</dl>
			</div>
		</aside>
	);
}

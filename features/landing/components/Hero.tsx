"use client";

import { Flag, Gauge, Timer } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export const Hero = () => {
	return (
		<section className="relative w-full min-h-[90vh] flex items-center justify-center overflow-hidden bg-black text-white">
			{/* Background Effects */}
			<div className="absolute inset-0 z-0 select-none">
				{/* Radial Gradient Base */}
				<div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-red-950/40 via-black to-black" />

				{/* Grid Pattern */}
				<div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20 mix-blend-soft-light" />

				{/* Floor Reflection */}
				<div className="absolute bottom-0 left-0 right-0 h-1/2 bg-gradient-to-t from-black to-transparent z-10" />
			</div>

			{/* Decorative Speed Lines */}
			<div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
				<div className="absolute top-[20%] -left-[10%] w-[120%] h-[2px] bg-gradient-to-r from-transparent via-primary/50 to-transparent -rotate-6 blur-[1px] animate-pulse duration-1000" />
				<div className="absolute top-[80%] -left-[10%] w-[120%] h-[4px] bg-gradient-to-r from-transparent via-white/10 to-transparent rotate-3 blur-[2px] animate-pulse duration-75" />
			</div>

			<div className="container relative z-20 mx-auto px-4 md:px-6 flex flex-col items-center text-center gap-8">
				{/* Season Badge */}
				<div className="inline-flex items-center rounded-full border border-red-500/30 bg-red-950/30 px-4 py-1.5 text-sm font-bold text-red-400 backdrop-blur-md animate-in fade-in slide-in-from-top-8 duration-700 shadow-[0_0_15px_rgba(239,68,68,0.2)]">
					<Flag className="mr-2 h-3.5 w-3.5 fill-current" />
					<span className="uppercase tracking-[0.2em]">Season 1: Ignition</span>
				</div>

				{/* Main Title */}
				<h1 className="text-6xl sm:text-7xl md:text-9xl font-black italic tracking-tighter uppercase drop-shadow-2xl animate-in zoom-in-95 duration-700">
					<span className="block text-white transform -skew-x-6">Pedal To</span>
					<span className="block text-transparent bg-clip-text bg-gradient-to-r from-red-500 via-red-600 to-orange-600 transform -skew-x-12 mt-[-0.1em] pb-4 drop-shadow-[0_4px_30px_rgba(220,38,38,0.5)]">
						The Metal
					</span>
				</h1>

				{/* Subtitle */}
				<p className="max-w-[700px] text-lg md:text-2xl text-gray-400 italic font-medium tracking-wide animate-in fade-in slide-in-from-bottom-4 duration-700 delay-200">
					The high-performance typing engine for serious racers.
					<span className="block text-gray-500 text-base mt-2 not-italic font-normal">
						Compete globally. Analyze stats. Dominate the track.
					</span>
				</p>

				{/* CTA Buttons */}
				<div className="flex flex-col sm:flex-row items-center gap-6 mt-8 animate-in fade-in slide-in-from-bottom-8 duration-700 delay-300">
					<Button
						asChild
						size="lg"
						className="group relative h-16 px-10 text-2xl font-black uppercase italic tracking-wider bg-red-600 hover:bg-red-500 text-white overflow-hidden transition-all transform hover:-translate-y-1 hover:skew-x-[-10deg] shadow-[0_10px_40px_-10px_rgba(220,38,38,0.5)]"
					>
						<Link href="/typing/practice">
							<span className="relative z-10 flex items-center">
								Start Engine{" "}
								<Gauge className="ml-3 h-6 w-6 group-hover:rotate-180 transition-transform duration-500" />
							</span>
							<div className="absolute inset-0 -translate-x-full group-hover:translate-x-0 bg-white/20 skew-x-12 transition-transform duration-500 ease-out" />
						</Link>
					</Button>

					<Button
						asChild
						variant="outline"
						size="lg"
						className="h-14 px-8 text-xl font-bold uppercase italic tracking-wider border-2 border-gray-800 bg-black/50 hover:bg-white/10 text-gray-300 hover:text-white hover:border-white transition-all transform hover:-translate-y-1"
					>
						<Link href="/about">
							Specs <Timer className="ml-2 h-5 w-5" />
						</Link>
					</Button>
				</div>

				{/* Stats Footer */}
				<div className="mt-20 w-full max-w-4xl grid grid-cols-3 gap-8 border-t border-white/5 pt-8 animate-in fade-in duration-1000 delay-500">
					<StatBlock label="Active Racers" value="12k" unit="+" />
					<StatBlock label="Avg Response" value="50" unit="ms" highlight />
					<StatBlock label="Races Completed" value="1.2" unit="M" />
				</div>
			</div>
		</section>
	);
};

const StatBlock = ({
	label,
	value,
	unit,
	highlight,
}: {
	label: string;
	value: string;
	unit: string;
	highlight?: boolean;
}) => (
	<div className="flex flex-col items-center justify-center space-y-1">
		<div className="flex items-baseline">
			<span
				className={`text-4xl md:text-5xl font-black italic tracking-tighter ${
					highlight ? "text-red-500" : "text-white"
				}`}
			>
				{value}
			</span>
			<span
				className={`text-xl font-bold ${
					highlight ? "text-red-400" : "text-gray-600"
				}`}
			>
				{unit}
			</span>
		</div>
		<span className="text-xs md:text-sm font-bold uppercase tracking-widest text-gray-600">
			{label}
		</span>
	</div>
);

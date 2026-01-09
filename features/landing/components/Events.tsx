"use client";

import { ArrowRight, Calendar, Clock, MapPin, Trophy } from "lucide-react";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const EVENTS = [
	{
		id: 1,
		title: "Neon City Grand Prix",
		date: "Oct 15, 2024",
		time: "20:00 UTC",
		prize: "$500 Pool",
		difficulty: "Pro",
		image: "bg-gradient-to-br from-purple-900 to-blue-900",
		status: "Registration Open",
	},
	{
		id: 2,
		title: "Desert Drift Series",
		date: "Oct 22, 2024",
		time: "18:00 UTC",
		prize: "Exclusive Badge",
		difficulty: "All Levels",
		image: "bg-gradient-to-br from-orange-900 to-red-900",
		status: "Coming Soon",
	},
	{
		id: 3,
		title: "Midnight Tokyo Run",
		date: "Nov 01, 2024",
		time: "22:00 UTC",
		prize: "Mechanical Keyboard",
		difficulty: "Elite",
		image: "bg-gradient-to-br from-pink-900 to-black",
		status: "Coming Soon",
	},
];

export const Events = () => {
	return (
		<section className="w-full py-20 bg-black text-white border-t border-white/5 relative overflow-hidden">
			{/* Bg Gradient */}
			<div className="absolute top-0 right-0 w-[500px] h-[500px] bg-red-900/10 blur-[100px] pointer-events-none" />

			<div className="container mx-auto px-4 md:px-6">
				<div className="flex flex-col md:flex-row justify-between items-end mb-12 gap-6">
					<div>
						<h2 className="text-4xl md:text-5xl font-black italic uppercase tracking-tighter mb-2">
							Upcoming <span className="text-red-600">Events</span>
						</h2>
						<p className="text-gray-400 max-w-xl">
							Official ranked tournaments and community races. Prove your speed
							on the big stage.
						</p>
					</div>
					<Button
						variant="link"
						className="text-red-500 hover:text-red-400 uppercase font-bold tracking-widest group"
					>
						View Full Calendar{" "}
						<ArrowRight className="ml-2 w-4 h-4 group-hover:translate-x-1 transition-transform" />
					</Button>
				</div>

				<div className="grid grid-cols-1 md:grid-cols-3 gap-6">
					{EVENTS.map((event) => (
						<EventCard key={event.id} event={event} />
					))}
				</div>
			</div>
		</section>
	);
};

const EventCard = ({ event }: { event: (typeof EVENTS)[0] }) => (
	<div className="group relative rounded-xl overflow-hidden border border-white/10 hover:border-red-600/50 transition-colors bg-gray-950">
		<div
			className={`h-32 ${event.image} relative p-6 flex flex-col justify-between`}
		>
			<div className="flex justify-between items-start">
				<Badge
					variant="secondary"
					className="bg-black/50 backdrop-blur-sm text-white border-none font-bold tracking-wide"
				>
					{event.difficulty}
				</Badge>
				{event.status === "Registration Open" && (
					<span className="flex h-3 w-3">
						<span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
						<span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
					</span>
				)}
			</div>
		</div>

		<div className="p-6 space-y-4">
			<div>
				<h3 className="text-2xl font-black italic uppercase tracking-tight group-hover:text-red-500 transition-colors">
					{event.title}
				</h3>
			</div>

			<div className="grid grid-cols-2 gap-4 text-sm text-gray-400">
				<div className="flex items-center gap-2">
					<Calendar className="w-4 h-4 text-red-600" />
					<span>{event.date}</span>
				</div>
				<div className="flex items-center gap-2">
					<Clock className="w-4 h-4 text-red-600" />
					<span>{event.time}</span>
				</div>
				<div className="col-span-2 flex items-center gap-2 text-gray-300 font-medium">
					<Trophy className="w-4 h-4 text-yellow-500" />
					<span>{event.prize}</span>
				</div>
			</div>

			<Button className="w-full font-bold uppercase tracking-wider bg-white/5 hover:bg-red-600 hover:text-white transition-all text-white border border-white/10 hover:border-transparent mt-4">
				{event.status === "Registration Open" ? "Register Now" : "Notify Me"}
			</Button>
		</div>
	</div>
);

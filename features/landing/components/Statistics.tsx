"use client";

import { Award, Clock, FileText, Monitor, Target, Users } from "lucide-react";

interface StatisticProps {
	icon: JSX.Element;
	label: string;
	value: string;
}

const statistics: StatisticProps[] = [
	{
		icon: <Users size={34} />,
		label: "Active Users",
		value: "800+",
	},
	{
		icon: <Award size={34} />,
		label: "Competitions Held",
		value: "120+",
	},
	{
		icon: <FileText size={34} />,
		label: "Tests Taken",
		value: "10,000+",
	},
	{
		icon: <Clock size={34} />,
		label: "Hours Practiced",
		value: "5,000+",
	},
	{
		icon: <Monitor size={34} />,
		label: "Typing Races",
		value: "1,200+",
	},
	{
		icon: <Target size={34} />,
		label: "Accuracy Achieved",
		value: "98%",
	},
];

export const Statistics = () => {
	return (
		<section
			id="statistics"
			className="w-full py-24 bg-black border-t border-white/5 relative"
		>
			{/* Bg Gradient */}
			<div className="absolute bottom-0 left-0 w-full h-1/2 bg-gradient-to-t from-red-900/10 to-transparent pointer-events-none" />

			<div className="container mx-auto px-4 md:px-6 relative z-10">
				<div className="text-center mb-16">
					<h2 className="text-3xl md:text-4xl font-black italic uppercase tracking-tighter text-white mb-4">
						Track <span className="text-red-600">Records</span>
					</h2>
					<p className="text-gray-400 font-medium">
						Real-time telemetry from racers worldwide.
					</p>
				</div>

				<div className="grid grid-cols-2 lg:grid-cols-3 gap-8 md:gap-12">
					{statistics.map(({ icon, label, value }: StatisticProps) => (
						<div
							key={label}
							className="flex flex-col items-center justify-center p-6 rounded-xl bg-white/5 border border-white/5 hover:border-red-600/30 hover:bg-white/10 transition-all group"
						>
							<div className="mb-4 text-red-500 group-hover:scale-110 transition-transform duration-300">
								{icon}
							</div>
							<h3 className="text-4xl lg:text-5xl font-black italic tracking-tight text-white mb-1">
								{value}
							</h3>
							<p className="text-sm font-bold uppercase tracking-widest text-gray-500 group-hover:text-gray-300 transition-colors">
								{label}
							</p>
						</div>
					))}
				</div>
			</div>
		</section>
	);
};

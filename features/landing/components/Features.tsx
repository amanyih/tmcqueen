import { Award, BarChart3, Flag, UserPlus } from "lucide-react";

const features = [
	{
		icon: BarChart3,
		title: "Lap reports",
		description:
			"Speed, raw speed, accuracy, consistency and burst — plus a per-second chart, a keyboard heatmap of missed keys and your slowest words.",
	},
	{
		icon: Flag,
		title: "Real-time races",
		description:
			"One click opens a lobby. Watch every racer's car move live, see your position, and get a podium when the flag drops.",
	},
	{
		icon: UserPlus,
		title: "Friends and invites",
		description:
			"Add friends by @username and invite them straight into a race. Strangers never show up in search.",
	},
	{
		icon: Award,
		title: "Badges and levels",
		description:
			"Over fifty badges for speed, accuracy, streaks, endurance and racing — and XP that levels you up as you go.",
	},
];

export const Features = () => (
	<section id="features" className="space-y-6">
		<h2 className="text-xl font-semibold tracking-tight">What you get</h2>
		<div className="grid gap-3 md:grid-cols-2">
			{features.map(({ icon: Icon, title, description }) => (
				<div key={title} className="rounded-xl border bg-card p-5">
					<span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary/10 text-primary">
						<Icon className="h-[18px] w-[18px]" />
					</span>
					<h3 className="mt-4 font-medium">{title}</h3>
					<p className="mt-1 text-sm leading-relaxed text-muted-foreground">
						{description}
					</p>
				</div>
			))}
		</div>
	</section>
);

const steps = [
	{
		title: "Warm up",
		description: "Pick a length and language and type. No account needed.",
	},
	{
		title: "Read your lap",
		description:
			"See exactly where you lost time, then drill your weak keys or retry the same text.",
	},
	{
		title: "Line up",
		description:
			"Sign in, add friends, start a race in one click and chase the podium.",
	},
];

export const HowItWorks = () => (
	<section id="howItWorks" className="space-y-6">
		<h2 className="text-xl font-semibold tracking-tight">How it works</h2>
		<ol className="grid gap-3 md:grid-cols-3">
			{steps.map((step, i) => (
				<li key={step.title} className="rounded-xl bg-surface p-5">
					<span className="font-mono text-sm text-primary">0{i + 1}</span>
					<h3 className="mt-2 font-medium">{step.title}</h3>
					<p className="mt-1 text-sm text-muted-foreground">
						{step.description}
					</p>
				</li>
			))}
		</ol>
	</section>
);

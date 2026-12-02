"use client";

import {
	ArrowRight,
	BookOpen,
	EyeOff,
	Flag,
	Globe,
	GraduationCap,
	Keyboard,
	Lock,
	Target,
	TrendingUp,
} from "lucide-react";
import Link from "next/link";
import { usePublicStats } from "@/features/landing/hooks/use-public-stats";
import { RACE_TEMPLATES, RULE_ORDER, WIN_RULES } from "@/features/race/rules";
import {
	ExternalLink,
	ORIGINS,
} from "@/features/shared/components/external-link";
import { LANGUAGES } from "@/features/shared/languages";

const SECTIONS = [
	["what", "What Keys is"],
	["origins", "Where Keys comes from"],
	["practice", "Practice"],
	["races", "Races"],
	["measure", "What we measure"],
	["privacy", "Your data"],
	["languages", "Languages & credits"],
	["faq", "Questions"],
] as const;

/** What Keys adapts from each of the sites it's based on. */
const ADAPTED = [
	{
		...ORIGINS.monkeytype,
		took: "The typing test: words by time or count, and how speed, raw speed, accuracy and consistency are counted.",
	},
	{
		...ORIGINS.keybr,
		took: "Training that follows your weak keys, and lessons that unlock one letter at a time once you're fast and accurate.",
	},
	{
		...ORIGINS.typeracer,
		took: "Racing other people live on the same text, with everyone's progress on a track.",
	},
];

const MODES = [
	{
		icon: Keyboard,
		name: "Typing test",
		text: "Common words, by time (15 s to an hour) or by count. Counts toward personal bests and the leaderboard.",
	},
	{
		icon: TrendingUp,
		name: "Adaptive",
		text: "Real words chosen to work the keys and letter pairs you miss or hesitate on. It learns from every test.",
	},
	{
		icon: Target,
		name: "Drills",
		text: "Thirty words aimed at one thing: weak keys, a keyboard row, keys you pick, numbers, punctuation or capitals.",
	},
	{
		icon: GraduationCap,
		name: "Lessons",
		text: "Start with six letters and unlock the next once every letter is fast and accurate, always with real words.",
	},
	{
		icon: BookOpen,
		name: "Real text",
		text: "Passages from public-domain classics, with their capitals and punctuation.",
	},
];

const MEASURES = [
	[
		"Net wpm",
		"Characters of correctly typed words, plus the space after each, per minute ÷ 5. Raw wpm counts every keystroke.",
	],
	[
		"Accuracy",
		"Correct keystrokes out of all keystrokes, including ones you fixed.",
	],
	["Consistency", "How steady your speed is from second to second."],
	[
		"Per key",
		"Presses, misses and the time to each key, collected across tests.",
	],
	[
		"Letter pairs",
		"How fast and cleanly you move between two keys, like th or qu.",
	],
	[
		"Fingers & hands",
		"Speed and misses per finger, from your keyboard layout.",
	],
	["Rhythm", "The spread of time between keys and your longest pause."],
	["Activity", "Tests per day, streaks and when you usually type."],
];

const FAQ = [
	[
		"Do I need an account?",
		"No. Practice works without one. Sign in to save results, keep a streak, get ranked and race. Your last result as a guest is saved when you sign in.",
	],
	["Is it free?", "Yes, everything is free."],
	[
		"How does adaptive practice choose words?",
		"Each key gets a score from how often you miss it and how long it takes, compared with your typical key. Words with weaker keys are picked more often, a quarter stay random so the text reads naturally, and it leans in harder as it learns more about you.",
	],
	[
		"Who can see my stats?",
		"Anyone can see your name, level, badges, best and average speed, number of tests, streak, personal bests, activity calendar and race totals. Your keyboard stats, typing habits, breakdowns and full history are only visible to you.",
	],
	[
		"How is a race won?",
		"The host picks the rule: balanced score (default), first past the post with a minimum accuracy, precision or pure speed. The results show everyone's deciding numbers.",
	],
	[
		"Can I race friends only?",
		"Yes. Make the race invite-only and invite friends, or anyone by their exact @username. Opening an invite always asks before you join.",
	],
	[
		"Which keyboard layouts work?",
		"Any. Finger stats assume the usual layout for the language (QWERTY, AZERTY or QWERTZ). Non-Latin scripts work with your system's input method.",
	],
];

function Section({
	id,
	title,
	children,
}: {
	id: string;
	title: string;
	children: React.ReactNode;
}) {
	return (
		<section
			id={id}
			aria-labelledby={`${id}-title`}
			className="scroll-mt-24 rounded-2xl border bg-card p-6"
		>
			<h2
				id={`${id}-title`}
				className="mb-4 text-lg font-semibold tracking-tight"
			>
				{title}
			</h2>
			{children}
		</section>
	);
}

export default function AboutPage() {
	const stats = usePublicStats();
	const s = stats.data;
	return (
		<main className="container flex-grow py-6 md:py-8">
			<div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[14rem_minmax(0,1fr)] xl:grid-cols-[14rem_minmax(0,1fr)_19rem]">
				<nav
					aria-label="On this page"
					className="hidden lg:sticky lg:top-20 lg:block lg:self-start"
				>
					<p className="mb-2 px-3 text-xs uppercase tracking-wider text-subtle">
						About
					</p>
					<ul className="space-y-0.5">
						{SECTIONS.map(([id, label]) => (
							<li key={id}>
								<a
									href={`#${id}`}
									className="block rounded-lg px-3 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
								>
									{label}
								</a>
							</li>
						))}
					</ul>
				</nav>

				<div className="min-w-0 space-y-5">
					<Section id="what" title="What Keys is">
						<p className="max-w-3xl text-[15px] leading-relaxed">
							Keys is a typing trainer that shows you exactly where you lose
							speed (which keys, which letter pairs, which fingers) and then
							gives you real words to fix it. When you want company, race
							friends live in{" "}
							<span className="font-medium">Typing McQueen</span>.
						</p>
						<div className="mt-5 flex flex-wrap gap-2">
							<Link
								href="/typing/practice"
								className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90"
							>
								Start typing <ArrowRight className="h-4 w-4" />
							</Link>
							<Link
								href="/typing/race"
								className="inline-flex items-center gap-1.5 rounded-lg border px-4 py-2 text-sm font-medium hover:bg-accent"
							>
								<Flag className="h-4 w-4" /> Race friends
							</Link>
						</div>
					</Section>

					<Section id="origins" title="Where Keys comes from">
						<p className="max-w-3xl text-[15px] leading-relaxed">
							Keys is an adapted version of{" "}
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
							, brought together in one place. We aren&apos;t trying to replace
							any of them: they came first, they do their own thing well, and
							they&apos;re worth your time.
						</p>
						<ul className="mt-5 grid gap-3 md:grid-cols-3">
							{ADAPTED.map((o) => (
								<li key={o.name} className="rounded-xl bg-muted/50 p-4">
									<p>
										<ExternalLink href={o.href}>{o.name}</ExternalLink>
									</p>
									<p className="mt-1.5 text-sm text-muted-foreground">
										{o.took}
									</p>
								</li>
							))}
						</ul>
					</Section>

					<Section id="practice" title="Practice">
						<ul className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
							{MODES.map((m) => (
								<li key={m.name} className="rounded-xl bg-muted/50 p-4">
									<p className="flex items-center gap-2 font-medium">
										<m.icon className="h-4 w-4 text-primary" />
										{m.name}
									</p>
									<p className="mt-1.5 text-sm text-muted-foreground">
										{m.text}
									</p>
								</li>
							))}
						</ul>
					</Section>

					<Section id="races" title="Races">
						<p className="text-sm text-muted-foreground">
							Start a lobby from a template, share the link, and race in real
							time. The host decides how the winner is picked:
						</p>
						<ul className="mt-4 grid gap-3 md:grid-cols-2">
							{RULE_ORDER.map((r) => {
								const rule = WIN_RULES[r];
								return (
									<li key={r} className="rounded-xl bg-muted/50 p-4">
										<p className="flex items-center gap-2 font-medium">
											<rule.icon className="h-4 w-4 text-primary" />
											{rule.label}
										</p>
										<p className="mt-1.5 text-sm text-muted-foreground">
											{rule.explain}
										</p>
									</li>
								);
							})}
						</ul>
						<div className="mt-4 overflow-x-auto">
							<table className="w-full min-w-[30rem] text-sm">
								<caption className="mb-2 text-left text-xs uppercase tracking-wider text-subtle">
									Templates
								</caption>
								<thead className="text-left text-xs text-muted-foreground">
									<tr>
										<th scope="col" className="pb-1.5 font-normal">
											Template
										</th>
										<th scope="col" className="pb-1.5 font-normal">
											Length
										</th>
										<th scope="col" className="pb-1.5 font-normal">
											Extras
										</th>
										<th scope="col" className="pb-1.5 font-normal">
											Winner
										</th>
									</tr>
								</thead>
								<tbody>
									{RACE_TEMPLATES.map((t) => (
										<tr key={t.id} className="border-t">
											<td className="py-1.5 font-medium">{t.name}</td>
											<td className="py-1.5">{t.subMode} words</td>
											<td className="py-1.5 text-muted-foreground">
												{[
													t.hasPunctuation && "punctuation",
													t.hasNumbers && "numbers",
												]
													.filter(Boolean)
													.join(", ") || "—"}
											</td>
											<td className="py-1.5 text-muted-foreground">
												{WIN_RULES[t.winRule].label}
												{t.winRule === "FIRST_PAST_POST" &&
													` (≥ ${t.minAccuracy}%)`}
											</td>
										</tr>
									))}
								</tbody>
							</table>
						</div>
					</Section>

					<Section id="measure" title="What we measure">
						<dl className="grid gap-x-6 gap-y-4 md:grid-cols-2">
							{MEASURES.map(([term, text]) => (
								<div key={term}>
									<dt className="text-sm font-medium">{term}</dt>
									<dd className="mt-0.5 text-sm text-muted-foreground">
										{text}
									</dd>
								</div>
							))}
						</dl>
					</Section>

					<Section id="privacy" title="Your data">
						<div className="grid grid-cols-1 gap-4 md:grid-cols-2">
							<div className="rounded-xl bg-muted/50 p-4">
								<p className="flex items-center gap-2 font-medium">
									<Globe className="h-4 w-4 text-primary" /> On your public
									profile
								</p>
								<p className="mt-1.5 text-sm text-muted-foreground">
									Name, @username, bio, avatar, level, badges, best and average
									speed, number of tests, time typed, streaks, personal bests,
									activity calendar and race totals.
								</p>
							</div>
							<div className="rounded-xl bg-muted/50 p-4">
								<p className="flex items-center gap-2 font-medium">
									<Lock className="h-4 w-4 text-primary" /> Only for you
								</p>
								<p className="mt-1.5 text-sm text-muted-foreground">
									Your email, keyboard and per-key stats, letter pairs, fingers,
									when you type, breakdowns, trends and your full history with
									every lap report.
								</p>
							</div>
						</div>
						<p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
							<EyeOff className="h-3.5 w-3.5" /> Guests&apos; key stats stay in
							their browser until they sign in.
						</p>
					</Section>

					<Section id="languages" title="Languages & credits">
						<ul className="flex flex-wrap gap-2">
							{LANGUAGES.map((l) => (
								<li
									key={l.id}
									className="rounded-full border px-3 py-1 text-sm"
									title={l.name}
								>
									<span lang={l.code} dir={l.dir}>
										{l.nativeName}
									</span>
								</li>
							))}
						</ul>
						<p className="mt-4 text-sm text-muted-foreground">
							Word lists (other than English and Amharic) are the most frequent
							words from{" "}
							<a
								className="underline underline-offset-4 hover:text-foreground"
								href="https://github.com/hermitdave/FrequencyWords"
								target="_blank"
								rel="noreferrer"
							>
								FrequencyWords
							</a>{" "}
							by Hermit Dave, built from OpenSubtitles (CC BY-SA 4.0), filtered
							with the{" "}
							<a
								className="underline underline-offset-4 hover:text-foreground"
								href="https://github.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words"
								target="_blank"
								rel="noreferrer"
							>
								LDNOOBW
							</a>{" "}
							lists (CC BY 4.0); our derived lists use the same license.
							Real-text passages are public domain, via Project Gutenberg.
						</p>
					</Section>

					<Section id="faq" title="Questions">
						<div className="divide-y">
							{FAQ.map(([q, a]) => (
								<details key={q} className="group py-3">
									<summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
										{q}
										<span
											className="text-subtle transition-transform group-open:rotate-45"
											aria-hidden
										>
											+
										</span>
									</summary>
									<p className="mt-2 max-w-3xl text-sm text-muted-foreground">
										{a}
									</p>
								</details>
							))}
						</div>
					</Section>
				</div>

				<aside className="space-y-4 lg:col-start-2 xl:col-start-auto xl:sticky xl:top-20 xl:self-start">
					<section
						aria-label="Right now"
						className="rounded-2xl border bg-card p-4"
					>
						<h2 className="mb-3 text-xs uppercase tracking-wider text-subtle">
							Right now
						</h2>
						<dl className="grid grid-cols-2 gap-3">
							{[
								["racing", s?.live.racing],
								["online", s?.live.racersOnline],
								["tests today", s?.testsToday],
								["words typed", s?.wordsTyped?.toLocaleString()],
								["typists", s?.racers?.toLocaleString()],
								["languages", s?.languages],
							].map(([label, value]) => (
								<div key={label as string}>
									<dt className="text-[10px] uppercase tracking-wider text-subtle">
										{label}
									</dt>
									<dd className="font-mono text-lg tabular-nums">
										{value ?? "–"}
									</dd>
								</div>
							))}
						</dl>
					</section>
					<section
						aria-label="Shortcuts"
						className="rounded-2xl border bg-card p-4"
					>
						<h2 className="mb-3 text-xs uppercase tracking-wider text-subtle">
							Shortcuts
						</h2>
						<dl className="space-y-2 text-sm">
							{[
								["esc", "New text / next lap"],
								["enter", "Next lap (on the report)"],
								["tab enter", "Restart"],
								["ctrl backspace", "Delete a word"],
							].map(([k, v]) => (
								<div
									key={k}
									className="flex items-center justify-between gap-3"
								>
									<dt>
										{k.split(" ").map((part) => (
											<kbd
												key={part}
												className="mr-1 rounded border px-1.5 font-mono text-xs"
											>
												{part}
											</kbd>
										))}
									</dt>
									<dd className="text-right text-muted-foreground">{v}</dd>
								</div>
							))}
						</dl>
					</section>
				</aside>
			</div>
		</main>
	);
}

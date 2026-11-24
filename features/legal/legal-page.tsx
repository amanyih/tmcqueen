import Link from "next/link";

export type LegalSection = { id: string; title: string; body: React.ReactNode };

/** Where privacy and account requests go (set NEXT_PUBLIC_CONTACT_EMAIL). */
export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL;

export function Contact() {
	return CONTACT_EMAIL ? (
		<a
			href={`mailto:${CONTACT_EMAIL}`}
			className="underline underline-offset-2"
		>
			{CONTACT_EMAIL}
		</a>
	) : (
		<span>the contact address on the About page</span>
	);
}

/** A legal document: contents in the left rail, the text in the center. */
export function LegalPage({
	title,
	summary,
	updated,
	sections,
	other,
}: {
	title: string;
	summary: string;
	updated: string;
	sections: LegalSection[];
	other: { href: string; label: string };
}) {
	return (
		<main className="container grid gap-8 py-8 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-12 md:py-10">
			<aside className="lg:sticky lg:top-20 lg:self-start">
				<nav aria-label="Contents" className="rounded-2xl border bg-card p-4">
					<p className="mb-3 text-xs uppercase tracking-wider text-subtle">
						Contents
					</p>
					<ol className="space-y-1.5 text-sm">
						{sections.map((s, i) => (
							<li key={s.id}>
								<a
									href={`#${s.id}`}
									className="flex gap-2 text-muted-foreground hover:text-foreground"
								>
									<span className="font-mono text-xs text-subtle tabular-nums">
										{String(i + 1).padStart(2, "0")}
									</span>
									{s.title}
								</a>
							</li>
						))}
					</ol>
					<div className="mt-4 border-t pt-3 text-xs text-muted-foreground">
						<p>Last updated {updated}</p>
						<Link
							href={other.href}
							className="mt-1 inline-block underline underline-offset-2"
						>
							{other.label}
						</Link>
					</div>
				</nav>
			</aside>
			<article className="max-w-3xl">
				<h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
					{title}
				</h1>
				<p className="mt-3 text-muted-foreground">{summary}</p>
				{sections.map((s, i) => (
					<section
						key={s.id}
						id={s.id}
						className="scroll-mt-24 border-t pt-6 mt-8"
					>
						<h2 className="flex items-baseline gap-3 text-lg font-semibold">
							<span className="font-mono text-xs text-subtle tabular-nums">
								{String(i + 1).padStart(2, "0")}
							</span>
							{s.title}
						</h2>
						<div className="mt-3 space-y-3 text-sm leading-relaxed text-muted-foreground [&_li]:ml-4 [&_li]:list-disc [&_strong]:text-foreground [&_ul]:space-y-1.5">
							{s.body}
						</div>
					</section>
				))}
			</article>
		</main>
	);
}

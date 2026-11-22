import { LANGUAGES } from "@/features/shared/languages";

/** Languages on offer and where their word lists come from. */
export function Credits() {
	return (
		<section aria-labelledby="credits" className="space-y-4">
			<h2 id="credits" className="text-xl font-semibold tracking-tight">
				Languages &amp; credits
			</h2>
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
			<p className="text-sm text-muted-foreground">
				Word lists (other than English and Amharic) are the most frequent words
				from{" "}
				<a
					className="underline underline-offset-4 hover:text-foreground"
					href="https://github.com/hermitdave/FrequencyWords"
					target="_blank"
					rel="noreferrer"
				>
					FrequencyWords
				</a>{" "}
				by Hermit Dave, built from OpenSubtitles, licensed{" "}
				<a
					className="underline underline-offset-4 hover:text-foreground"
					href="https://creativecommons.org/licenses/by-sa/4.0/"
					target="_blank"
					rel="noreferrer"
				>
					CC BY-SA 4.0
				</a>
				. Offensive words are filtered with the{" "}
				<a
					className="underline underline-offset-4 hover:text-foreground"
					href="https://github.com/LDNOOBW/List-of-Dirty-Naughty-Obscene-and-Otherwise-Bad-Words"
					target="_blank"
					rel="noreferrer"
				>
					LDNOOBW
				</a>{" "}
				lists (CC BY 4.0). Our derived lists are shared under the same license.
			</p>
		</section>
	);
}

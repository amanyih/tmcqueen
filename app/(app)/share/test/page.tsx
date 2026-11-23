import type { Metadata } from "next";
import Link from "next/link";
import { testCardImage } from "@/features/share/card-urls";
import {
	decodeSharedTest,
	encodeSharedTest,
	sameTestHref,
	sharedTestLabel,
} from "@/features/share/test-share";

type Props = { searchParams: Promise<Record<string, string | string[]>> };

const parse = async (props: Props) => {
	const raw = await props.searchParams;
	const q = new URLSearchParams();
	for (const [k, v] of Object.entries(raw)) {
		if (typeof v === "string") q.set(k, v);
	}
	return decodeSharedTest(q);
};

export async function generateMetadata(props: Props): Promise<Metadata> {
	const t = await parse(props);
	const who = t.name ?? "Someone";
	const title = `${who} typed ${t.wpm} wpm`;
	const description = `${sharedTestLabel(t)} · ${t.accuracy}% accuracy. Can you beat it? Take the same test on Keys, no account needed.`;
	const image = testCardImage(encodeSharedTest(t));
	return {
		title,
		description,
		openGraph: {
			title,
			description,
			images: [{ url: image, width: 1200, height: 630 }],
		},
		twitter: {
			card: "summary_large_image",
			title,
			description,
			images: [image],
		},
	};
}

/** A shared test result: the card, and the same test one click away. */
export default async function SharedTestPage(props: Props) {
	const t = await parse(props);
	return (
		<main className="container flex flex-grow flex-col items-center justify-center gap-8 py-12">
			<div className="w-full max-w-3xl overflow-hidden rounded-2xl border bg-card shadow-sm">
				{/* biome-ignore lint/performance/noImgElement: generated card image */}
				<img
					src={testCardImage(encodeSharedTest(t))}
					alt={`${t.name ?? "Someone"} typed ${t.wpm} wpm at ${t.accuracy}% accuracy (${sharedTestLabel(t)})`}
					width={1200}
					height={630}
					className="h-auto w-full"
				/>
			</div>
			<div className="flex flex-col items-center gap-3 text-center">
				<h1 className="text-2xl font-semibold tracking-tight">
					Can you beat {t.wpm} wpm?
				</h1>
				<p className="text-sm text-muted-foreground">
					Same test: {sharedTestLabel(t)}. No account needed.
				</p>
				<div className="flex gap-2">
					<Link
						href={sameTestHref(t)}
						className="inline-flex h-10 items-center rounded-lg bg-primary px-5 text-sm font-medium text-primary-foreground hover:bg-primary/90"
					>
						Take the same test
					</Link>
					<Link
						href="/typing/race"
						className="inline-flex h-10 items-center rounded-lg border px-5 text-sm font-medium hover:bg-accent"
					>
						Race friends
					</Link>
				</div>
			</div>
		</main>
	);
}

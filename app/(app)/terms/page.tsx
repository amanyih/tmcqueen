import type { Metadata } from "next";
import Link from "next/link";
import { Contact, LegalPage } from "@/features/legal/legal-page";

export const metadata: Metadata = {
	title: "Terms of service",
	description:
		"The rules for using Keys: accounts, fair play, content and liability.",
};

const UPDATED = "November 24, 2026";

export default function TermsPage() {
	return (
		<LegalPage
			title="Terms of service"
			summary="The short version: type honestly, be decent in races and chat, and understand that Keys is a free service provided as it is."
			updated={UPDATED}
			other={{ href: "/privacy", label: "Privacy policy" }}
			sections={[
				{
					id: "agreement",
					title: "Using Keys",
					body: (
						<p>
							By using Keys you agree to these terms and to the{" "}
							<Link href="/privacy" className="underline underline-offset-2">
								privacy policy
							</Link>
							. If you don&apos;t agree, please don&apos;t use the site. You can
							practice and race without an account.
						</p>
					),
				},
				{
					id: "account",
					title: "Your account",
					body: (
						<ul>
							<li>
								You need to be at least 13 (or the minimum age in your country)
								to create an account.
							</li>
							<li>
								Keep your sign-in details to yourself; you&apos;re responsible
								for what happens on your account.
							</li>
							<li>One person, one account for the leaderboards.</li>
							<li>You can delete your account at any time in Settings.</li>
						</ul>
					),
				},
				{
					id: "fair-play",
					title: "Fair play",
					body: (
						<>
							<p>
								Results and races only mean something if they&apos;re real.
								Don&apos;t:
							</p>
							<ul>
								<li>
									use scripts, macros, bots or anything that types for you;
								</li>
								<li>
									paste text, edit requests, or submit results you didn&apos;t
									type;
								</li>
								<li>
									let someone else type on your account, or use several accounts
									to rank more than once;
								</li>
								<li>
									interfere with the service or other people&apos;s races.
								</li>
							</ul>
							<p>
								We check results automatically. Results that don&apos;t add up
								are rejected; results that look scripted aren&apos;t ranked. We
								may remove results, hide accounts from leaderboards, or close
								accounts that break these rules.
							</p>
						</>
					),
				},
				{
					id: "conduct",
					title: "Names, chat and conduct",
					body: (
						<p>
							Usernames, display names, bios, avatars and race chat must not be
							abusive, hateful, sexual, impersonate someone else, or contain
							spam or anything illegal. We may change or remove such content and
							restrict accounts that post it.
						</p>
					),
				},
				{
					id: "your-content",
					title: "Your content and ours",
					body: (
						<>
							<p>
								You keep what you write (profile and chat). You let us store and
								show it to run the service, for example showing your name on a
								leaderboard or your message in a race room.
							</p>
							<p>
								Practice words come from frequency lists (FrequencyWords, CC
								BY-SA 4.0) and passages from public-domain books via Project
								Gutenberg. The Keys name, design and code belong to us.
							</p>
						</>
					),
				},
				{
					id: "service",
					title: "The service",
					body: (
						<p>
							Keys is free and provided &quot;as is&quot;. We work to keep it
							running and your data safe, but we can&apos;t promise it will
							always be available or error-free, and we may change or stop
							features. To the extent the law allows, we aren&apos;t liable for
							indirect losses or lost data arising from your use of Keys.
							Nothing here limits rights you have by law as a consumer.
						</p>
					),
				},
				{
					id: "changes",
					title: "Changes and contact",
					body: (
						<p>
							We may update these terms; if a change matters, we&apos;ll say so
							on the site before it applies. Questions: <Contact />.
						</p>
					),
				},
			]}
		/>
	);
}

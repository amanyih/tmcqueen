import type { Metadata } from "next";
import Link from "next/link";
import { Contact, LegalPage } from "@/features/legal/legal-page";

export const metadata: Metadata = {
	title: "Privacy policy",
	description:
		"What Keys collects, why, who can see it, and how to get or delete it.",
};

const UPDATED = "November 24, 2026";

export default function PrivacyPage() {
	return (
		<LegalPage
			title="Privacy policy"
			summary="Keys keeps what it needs to run typing tests and races and to show you your progress. No ads, no third-party trackers, and nothing is sold. You can download or delete your data at any time from Settings."
			updated={UPDATED}
			other={{ href: "/terms", label: "Terms of service" }}
			sections={[
				{
					id: "collect",
					title: "What we collect",
					body: (
						<>
							<p>
								<strong>Your account.</strong> Email address, display name,
								@username, avatar and bio. A password is stored only as a
								one-way hash. If you sign in with Google or GitHub we receive
								your name, email and profile picture from them.
							</p>
							<p>
								<strong>Your typing.</strong> For each test: speed, accuracy,
								the timing between key presses, per-second speed, which keys and
								letter pairs you missed or were slow on, and the test settings.
								For races: your progress through the text as our server saw it,
								your finish time, mistakes and place, and chat messages.
							</p>
							<p>
								<strong>Social.</strong> Friends and friend requests, race
								invitations and notifications.
							</p>
							<p>
								<strong>Technical.</strong> Your sign-in sessions record the IP
								address and browser they were made from. Request rates are
								counted per IP address in memory to stop abuse; those counts are
								not stored. We count a few product events (a race created, a
								link opened, a result shared) to see whether the site is
								growing.
							</p>
							<p>
								<strong>In your browser.</strong> Your preferences (theme,
								typing and keyboard settings), a test you took before signing
								in, and sign-in cookies. We use no advertising or analytics
								cookies.
							</p>
						</>
					),
				},
				{
					id: "use",
					title: "How we use it",
					body: (
						<ul>
							<li>
								To run tests and races, and to show your results, history and
								stats.
							</li>
							<li>
								To pick practice words that target your weak keys (Adaptive
								practice) and to show how you improve.
							</li>
							<li>
								To keep leaderboards fair: results are checked for numbers that
								don&apos;t add up or a rhythm that looks scripted, and
								unverified accounts aren&apos;t ranked.
							</li>
							<li>
								To send account emails (verification, password reset). No
								marketing email.
							</li>
						</ul>
					),
				},
				{
					id: "public",
					title: "What others can see",
					body: (
						<>
							<p>
								Your public profile shows your display name, @username, avatar,
								bio, level, badges, best speeds, activity and race history.
								Leaderboards show your best result per test. People in a race
								see your name, progress and chat.
							</p>
							<p>
								Your full history, per-key stats, email and settings are
								private.
							</p>
							<p>
								<strong>Ghosts.</strong> When a quick race is short of racers,
								it can replay a recording of a real run (your progress over
								time, nothing you typed) from a verified typist, shown as a
								labelled ghost under their name. You can turn this off in
								Settings › Privacy &amp; data.
							</p>
						</>
					),
				},
				{
					id: "share",
					title: "Who we share it with",
					body: (
						<>
							<p>
								We don&apos;t sell or rent your data, and we don&apos;t share it
								with advertisers. It is shared only with the services that run
								Keys for us (hosting, database and email delivery), with Google
								or GitHub if you choose to sign in with them, and if the law
								requires it.
							</p>
						</>
					),
				},
				{
					id: "keep",
					title: "How long we keep it",
					body: (
						<p>
							As long as your account exists. When you delete your account, your
							profile, results, stats, badges, friendships, notifications and
							chat messages are deleted right away. Races you took part in with
							other people stay for them, without you. Product event counts are
							kept without your identity.
						</p>
					),
				},
				{
					id: "rights",
					title: "Your choices and rights",
					body: (
						<>
							<ul>
								<li>
									<strong>Download</strong> everything we keep about you:
									Settings › Privacy &amp; data › Download my data.
								</li>
								<li>
									<strong>Correct</strong> your profile at any time from your
									profile page.
								</li>
								<li>
									<strong>Delete</strong> your account and data: Settings ›
									Privacy &amp; data › Delete account.
								</li>
								<li>
									<strong>Opt out</strong> of being used as a ghost, and turn
									off kinds of notifications, in Settings.
								</li>
							</ul>
							<p>
								Depending on where you live (for example in the EU or UK), you
								may also have the right to object to or restrict how we use your
								data, and to complain to your data protection authority. For any
								request, contact <Contact />.
							</p>
						</>
					),
				},
				{
					id: "security",
					title: "Security",
					body: (
						<p>
							Connections are encrypted, passwords are hashed, and access to
							your data needs your sign-in. No system is perfectly secure; if
							something goes wrong that affects you, we&apos;ll tell you.
						</p>
					),
				},
				{
					id: "children",
					title: "Children",
					body: (
						<p>
							Keys isn&apos;t aimed at children under 13 (or the minimum age in
							your country), and they shouldn&apos;t create an account. Practice
							and races work without one.
						</p>
					),
				},
				{
					id: "changes",
					title: "Changes and contact",
					body: (
						<p>
							If this policy changes in a way that matters, we&apos;ll say so on
							the site before it applies. Questions: <Contact />. See also the{" "}
							<Link href="/terms" className="underline underline-offset-2">
								terms of service
							</Link>
							.
						</p>
					),
				},
			]}
		/>
	);
}

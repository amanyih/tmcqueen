import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { browser } from "wxt/browser";
import {
	getResults,
	getSettings,
	type PageResult,
	type Settings,
	setSettings,
} from "@/extension/lib/store";
import { Practice } from "./practice";
import "./style.css";

const SITE = "https://keys.amanuelh.com";

function ago(at: number) {
	const s = Math.round((Date.now() - at) / 1000);
	if (s < 60) return "just now";
	if (s < 3600) return `${Math.round(s / 60)}m ago`;
	if (s < 86_400) return `${Math.round(s / 3600)}h ago`;
	return `${Math.round(s / 86_400)}d ago`;
}

function Switch({
	checked,
	onChange,
	label,
	hint,
}: {
	checked: boolean;
	onChange: (v: boolean) => void;
	label: string;
	hint?: string;
}) {
	return (
		<label className="toggle">
			<span>
				{label}
				{hint && <small>{hint}</small>}
			</span>
			<span className="switch">
				<input
					type="checkbox"
					role="switch"
					aria-checked={checked}
					checked={checked}
					onChange={(e) => onChange(e.target.checked)}
				/>
				<span />
			</span>
		</label>
	);
}

type Tab = "practice" | "recent" | "settings";

function Popup() {
	const [tab, setTab] = useState<Tab>("practice");
	const [results, setResults] = useState<PageResult[]>([]);
	const [settings, setLocal] = useState<Settings | null>(null);
	const [shortcut, setShortcut] = useState<string | null>(null);
	const [host, setHost] = useState<string | null>(null);

	useEffect(() => {
		void getResults().then(setResults);
		void getSettings().then(setLocal);
		void browser.commands.getAll().then((all) => {
			setShortcut(
				all.find((c) => c.name === "type-selection")?.shortcut || null,
			);
		});
		void browser.tabs
			.query({ active: true, currentWindow: true })
			.then(([t]) => {
				try {
					const url = t?.url ? new URL(t.url) : null;
					setHost(url && /^https?:$/.test(url.protocol) ? url.hostname : null);
				} catch {
					setHost(null);
				}
			});
	}, []);

	if (!settings) return null;
	const update = async (patch: Partial<Settings>) =>
		setLocal(await setSettings(patch));

	return (
		<>
			<header>
				<span className="mark" aria-hidden>
					K
				</span>
				<span className="brand">keys</span>
				<nav className="tabs" aria-label="Sections">
					{(
						[
							["practice", "Practice"],
							["recent", "Recent"],
							["settings", "Settings"],
						] as const
					).map(([id, label]) => (
						<button
							key={id}
							type="button"
							aria-current={tab === id ? "page" : undefined}
							onClick={() => setTab(id)}
						>
							{label}
						</button>
					))}
				</nav>
			</header>
			<main>
				{tab === "practice" && (
					<Practice
						initial={settings.test}
						onSaved={(r) => setResults((list) => [r, ...list])}
					/>
				)}
				{tab === "recent" && <Recent results={results} />}
				{tab === "settings" && (
					<SettingsView
						settings={settings}
						update={update}
						shortcut={shortcut}
						host={host}
					/>
				)}
			</main>
		</>
	);
}

function Recent({ results }: { results: PageResult[] }) {
	const recent = results.slice(0, 10);
	const avg = (pick: (r: PageResult) => number) =>
		recent.length
			? recent.reduce((a, r) => a + pick(r), 0) / recent.length
			: null;
	if (!results.length) {
		return (
			<section>
				<h2>Recent</h2>
				<p className="empty">
					Nothing typed yet. Take a test in Practice, or select a paragraph on
					any page and type it where it is.
				</p>
			</section>
		);
	}
	return (
		<section aria-labelledby="recent">
			<h2 id="recent">Last {recent.length}</h2>
			<dl className="summary">
				<div>
					<dt>avg wpm</dt>
					<dd className="mono">{Math.round(avg((r) => r.wpm) ?? 0)}</dd>
				</div>
				<div>
					<dt>accuracy</dt>
					<dd className="mono">{Math.round(avg((r) => r.accuracy) ?? 0)}%</dd>
				</div>
				<div>
					<dt>all time</dt>
					<dd className="mono">{results.length}</dd>
				</div>
			</dl>
			<ul className="list">
				{results.slice(0, 30).map((r) => (
					<li key={r.id}>
						<span className="mono">{Math.round(r.wpm)} wpm</span>
						<span className="mono">{Math.round(r.accuracy)}%</span>
						<span className="site">
							{r.source === "test" ? (r.label ?? "Test") : (r.site ?? "A page")}
						</span>
						<span className="ago">{ago(r.at)}</span>
					</li>
				))}
			</ul>
		</section>
	);
}

function SettingsView({
	settings,
	update,
	shortcut,
	host,
}: {
	settings: Settings;
	update: (patch: Partial<Settings>) => Promise<void>;
	shortcut: string | null;
	host: string | null;
}) {
	const quiet = host ? settings.quietSites.includes(host) : false;
	return (
		<>
			<section aria-labelledby="ways">
				<h2 id="ways">Type what you read</h2>
				<ul className="ways">
					<li>
						<span>Select text</span>
						<span>then press Type this</span>
					</li>
					<li>
						<span>Right-click a selection</span>
						<span>Type this with Keys</span>
					</li>
					<li>
						<span>Shortcut</span>
						<span>
							{shortcut ? (
								shortcut.split("+").map((k) => <kbd key={k}>{k}</kbd>)
							) : (
								<button
									type="button"
									className="link"
									onClick={() =>
										void browser.tabs.create({
											url: "chrome://extensions/shortcuts",
										})
									}
								>
									Set a shortcut
								</button>
							)}
						</span>
					</li>
				</ul>
			</section>
			<section aria-labelledby="options">
				<h2 id="options">On pages</h2>
				<Switch
					label="Show Type this next to selected text"
					checked={settings.chip}
					onChange={(chip) => void update({ chip })}
				/>
				{host && settings.chip && (
					<Switch
						label={`Hide it on ${host}`}
						hint="The menu and shortcut still work here."
						checked={quiet}
						onChange={(on) =>
							void update({
								quietSites: on
									? [...settings.quietSites, host]
									: settings.quietSites.filter((h) => h !== host),
							})
						}
					/>
				)}
			</section>
			<a className="open" href={SITE} target="_blank" rel="noreferrer">
				Open Keys for full practice, stats and races
			</a>
		</>
	);
}

createRoot(document.getElementById("root") as HTMLElement).render(<Popup />);

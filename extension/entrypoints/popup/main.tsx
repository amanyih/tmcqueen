import { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { browser } from "wxt/browser";
import {
	DEFAULT_SETTINGS,
	getResults,
	getSettings,
	type PageResult,
	type Settings,
	setSettings,
} from "@/extension/lib/store";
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

function Popup() {
	const [results, setResults] = useState<PageResult[]>([]);
	const [settings, setLocal] = useState<Settings>(DEFAULT_SETTINGS);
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
			.then(([tab]) => {
				try {
					const url = tab?.url ? new URL(tab.url) : null;
					setHost(url && /^https?:$/.test(url.protocol) ? url.hostname : null);
				} catch {
					setHost(null);
				}
			});
	}, []);

	const update = async (patch: Partial<Settings>) =>
		setLocal(await setSettings(patch));
	const recent = results.slice(0, 10);
	const avg = (pick: (r: PageResult) => number) =>
		recent.length
			? recent.reduce((a, r) => a + pick(r), 0) / recent.length
			: null;
	const wpm = avg((r) => r.wpm);
	const acc = avg((r) => r.accuracy);
	const quiet = host ? settings.quietSites.includes(host) : false;

	return (
		<>
			<header>
				<span className="mark" aria-hidden>
					K
				</span>
				<span className="brand">keys</span>
				<a href={SITE} target="_blank" rel="noreferrer">
					Open Keys
				</a>
			</header>
			<main>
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

				<section aria-labelledby="recent">
					<h2 id="recent">Recent</h2>
					{recent.length === 0 ? (
						<p className="empty">
							Nothing typed yet. Select a paragraph on any page and start typing
							it where it is.
						</p>
					) : (
						<>
							<dl className="summary">
								<div>
									<dt>avg wpm</dt>
									<dd className="mono">{Math.round(wpm ?? 0)}</dd>
								</div>
								<div>
									<dt>accuracy</dt>
									<dd className="mono">{Math.round(acc ?? 0)}%</dd>
								</div>
								<div>
									<dt>typed</dt>
									<dd className="mono">{results.length}</dd>
								</div>
							</dl>
							<ul className="list">
								{recent.slice(0, 5).map((r) => (
									<li key={r.id}>
										<span className="mono">{Math.round(r.wpm)} wpm</span>
										<span className="mono">{Math.round(r.accuracy)}%</span>
										<span className="site">{r.site ?? "a page"}</span>
										<span className="ago">{ago(r.at)}</span>
									</li>
								))}
							</ul>
						</>
					)}
				</section>

				<section aria-labelledby="options">
					<h2 id="options">Options</h2>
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
			</main>
		</>
	);
}

createRoot(document.getElementById("root") as HTMLElement).render(<Popup />);

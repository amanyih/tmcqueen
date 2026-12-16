import { useCallback, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { browser } from "wxt/browser";
import {
	type Account,
	getAccount,
	LINK_PAGE,
	link,
	SITE,
	sync,
	unlink,
} from "@/extension/lib/account";
import {
	getResults,
	getSettings,
	type PageResult,
	type Settings,
	setSettings,
} from "@/extension/lib/store";
import { Practice } from "./practice";
import "./style.css";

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
	const reloadResults = useCallback(
		() => void getResults().then(setResults),
		[],
	);

	useEffect(() => {
		void getResults().then(setResults);
		// Catch up anything that didn't reach the account yet.
		void sync()
			.then((n) => (n ? getResults().then(setResults) : undefined))
			.catch(() => {});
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
						results={results}
						onSynced={reloadResults}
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

function AccountView({
	results,
	onSynced,
}: {
	results: PageResult[];
	onSynced: () => void;
}) {
	const [account, setAccount] = useState<Account | null | undefined>();
	const [code, setCode] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [busy, setBusy] = useState(false);
	useEffect(() => {
		void getAccount().then(setAccount);
		// Linking happens in a site tab; pick it up when it lands.
		const changed = (changes: Record<string, unknown>) => {
			if ("account" in changes) void getAccount().then(setAccount);
			if ("results" in changes) onSynced();
		};
		browser.storage.onChanged.addListener(changed);
		return () => browser.storage.onChanged.removeListener(changed);
	}, [onSynced]);
	if (account === undefined) return null;
	const waiting = results.filter((r) => !r.synced).length;

	if (account) {
		return (
			<section aria-labelledby="account" className="account">
				<h2 id="account">Account</h2>
				<p>
					Linked to <strong>{account.displayName}</strong> (@{account.username}
					).{" "}
					{waiting
						? `${waiting} ${waiting === 1 ? "result" : "results"} still to send.`
						: "Everything you type here tunes Smart practice on Keys."}
				</p>
				<p>Results from here never count for bests or leaderboards.</p>
				<div className="row">
					<button
						type="button"
						className="ghost small"
						style={{ marginLeft: 0 }}
						onClick={() => void unlink().then(() => setAccount(null))}
					>
						Unlink
					</button>
				</div>
			</section>
		);
	}

	const submit = async () => {
		setBusy(true);
		setError(null);
		try {
			setAccount(await link(code));
			setCode("");
		} catch (e) {
			setError(e instanceof Error ? e.message : "Couldn't link.");
		} finally {
			setBusy(false);
		}
	};
	return (
		<section aria-labelledby="account" className="account">
			<h2 id="account">Account</h2>
			<p>
				Link your Keys account so what you type here tunes Smart practice there.{" "}
				{results.length ? "What you've typed so far comes along. " : ""}
				Nothing here counts for bests or leaderboards.
			</p>
			<div className="row">
				<button
					type="button"
					className="primary"
					onClick={() => void browser.tabs.create({ url: LINK_PAGE })}
				>
					Link to Keys
				</button>
			</div>
			<form
				className="row"
				onSubmit={(e) => {
					e.preventDefault();
					void submit();
				}}
			>
				<input
					aria-label="Link code"
					placeholder="Or paste a link code"
					value={code}
					onChange={(e) => setCode(e.target.value)}
				/>
				<button
					type="submit"
					className="ghost small"
					disabled={busy || !code.trim()}
				>
					Link
				</button>
			</form>
			{error && (
				<p className="error" role="alert">
					{error}
				</p>
			)}
		</section>
	);
}

function SettingsView({
	settings,
	update,
	shortcut,
	host,
	results,
	onSynced,
}: {
	results: PageResult[];
	onSynced: () => void;
	settings: Settings;
	update: (patch: Partial<Settings>) => Promise<void>;
	shortcut: string | null;
	host: string | null;
}) {
	const quiet = host ? settings.quietSites.includes(host) : false;
	return (
		<>
			<AccountView results={results} onSynced={onSynced} />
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

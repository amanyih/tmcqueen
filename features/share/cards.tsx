/**
 * Share cards (1200×630) drawn with next/og: a test result, or a race
 * (an open lobby inviting people in, or a finished race's podium).
 * Plain flexbox only — that's what ImageResponse supports.
 */

export const CARD = { width: 1200, height: 630 } as const;

const ink = "#1a1616";
const muted = "#6f6767";
const line = "#e6e1e0";
const paper = "#fcfbfb";
const accent = "#c1281b";

function Frame({ children }: { children: React.ReactNode }) {
	return (
		<div
			style={{
				width: "100%",
				height: "100%",
				display: "flex",
				flexDirection: "column",
				background: paper,
				color: ink,
				padding: "56px 64px",
				fontFamily: "Geist",
				position: "relative",
			}}
		>
			{/* racing stripes */}
			<div
				style={{
					position: "absolute",
					right: 64,
					top: 0,
					bottom: 0,
					width: 140,
					display: "flex",
					gap: 18,
					transform: "skewX(-14deg)",
				}}
			>
				{[0.16, 0.1, 0.06].map((o) => (
					<div
						key={o}
						style={{
							display: "flex",
							flex: 1,
							background: accent,
							opacity: o,
						}}
					/>
				))}
			</div>
			<div style={{ display: "flex", alignItems: "center", gap: 14 }}>
				<div
					style={{
						width: 44,
						height: 44,
						borderRadius: 11,
						background: accent,
						color: "white",
						display: "flex",
						alignItems: "center",
						justifyContent: "center",
						fontSize: 28,
						fontWeight: 700,
						transform: "rotate(-8deg)",
					}}
				>
					K
				</div>
				<div
					style={{
						display: "flex",
						fontSize: 30,
						fontWeight: 700,
						letterSpacing: -1,
					}}
				>
					keys
				</div>
			</div>
			{children}
		</div>
	);
}

export type TestCardData = {
	wpm: number;
	accuracy: number;
	raw?: number;
	consistency?: number;
	burst?: number;
	seconds?: number;
	chars?: { correct: number; incorrect: number; fixed: number };
	series?: number[];
	weakKeys?: string[];
	best?: boolean;
	test: string;
	name?: string;
	/** QR code (data URI) to the same test, and the site's address. */
	qr: string;
	site: string;
};

/** The speed line as an SVG image (filled area + stroke), in card colors. */
function sparkline(points: number[], width: number, height: number) {
	// Fit the range (with some headroom) so the shape of the run shows.
	const top = Math.max(...points, 1);
	const bottom = Math.min(...points);
	const pad = Math.max(4, (top - bottom) * 0.25);
	const max = top + pad;
	const min = Math.max(0, bottom - pad);
	const span = max - min || 1;
	const step = width / (points.length - 1);
	const xy = points.map(
		(p, i) => [i * step, 4 + (height - 8) * (1 - (p - min) / span)] as const,
	);
	const line = xy
		.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`)
		.join(" ");
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><path d="${line} L${width} ${height} L0 ${height} Z" fill="${accent}" fill-opacity="0.08"/><path d="${line}" fill="none" stroke="${accent}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
	return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

/**
 * A practice result: the speed big, the numbers from the lap report, the
 * speed line and characters, and a QR code to take the same test.
 */
export function TestCard(d: TestCardData) {
	const stats = [
		["accuracy", `${d.accuracy}%`],
		...(d.raw ? [["raw", `${d.raw}`]] : []),
		...(d.consistency ? [["consistency", `${d.consistency}%`]] : []),
		...(d.burst ? [["burst", `${d.burst}`]] : []),
		...(d.seconds ? [["time", `${d.seconds}s`]] : []),
	];
	const chars = d.chars;
	const charTotal = chars
		? chars.correct + chars.incorrect + chars.fixed || 1
		: 1;
	const leftWidth = 1200 - 128 - 40 - QR_PANEL_WIDTH;
	return (
		<Frame>
			<div style={{ display: "flex", flex: 1, gap: 40, marginTop: 22 }}>
				<div
					style={{
						display: "flex",
						flexDirection: "column",
						flex: 1,
						minWidth: 0,
					}}
				>
					<div
						style={{
							display: "flex",
							fontSize: 20,
							color: accent,
							letterSpacing: 3,
							textTransform: "uppercase",
						}}
					>
						Practice · {d.test}
					</div>
					<div
						style={{
							display: "flex",
							alignItems: "center",
							gap: 14,
							marginTop: 6,
							fontSize: 24,
							color: muted,
						}}
					>
						{d.name ? `${d.name} typed` : "Typing result"}
						{d.best && (
							<div
								style={{
									display: "flex",
									fontSize: 18,
									fontWeight: 700,
									color: accent,
									background: "#fbe9e7",
									borderRadius: 999,
									padding: "4px 14px",
								}}
							>
								New personal best
							</div>
						)}
					</div>
					<div style={{ display: "flex", alignItems: "flex-end", gap: 14 }}>
						<div
							style={{
								display: "flex",
								fontSize: 136,
								fontWeight: 700,
								lineHeight: 1,
								letterSpacing: -6,
							}}
						>
							{d.wpm}
						</div>
						<div
							style={{
								display: "flex",
								fontSize: 44,
								color: accent,
								fontWeight: 700,
								marginBottom: 16,
							}}
						>
							wpm
						</div>
					</div>
					<div style={{ display: "flex", gap: 34, marginTop: 10 }}>
						{stats.map(([label, value]) => (
							<div
								key={label}
								style={{ display: "flex", flexDirection: "column" }}
							>
								<div
									style={{
										display: "flex",
										fontSize: 15,
										color: muted,
										textTransform: "uppercase",
										letterSpacing: 2,
									}}
								>
									{label}
								</div>
								<div style={{ display: "flex", fontSize: 32, fontWeight: 700 }}>
									{value}
								</div>
							</div>
						))}
					</div>
					{d.series && d.series.length > 1 && (
						// biome-ignore lint/performance/noImgElement: next/og renders plain img
						<img
							src={sparkline(d.series, leftWidth, 70)}
							width={leftWidth}
							height={70}
							alt=""
							style={{ marginTop: 16 }}
						/>
					)}
					{chars && (
						<div
							style={{
								display: "flex",
								flexDirection: "column",
								gap: 8,
								marginTop: 12,
							}}
						>
							<div
								style={{
									display: "flex",
									height: 10,
									gap: 3,
									borderRadius: 5,
									overflow: "hidden",
								}}
							>
								{[
									[chars.correct, ink],
									[chars.incorrect, accent],
									[chars.fixed, "#b8860b"],
								]
									.filter(([n]) => (n as number) > 0)
									.map(([n, color]) => (
										<div
											key={color as string}
											style={{
												display: "flex",
												width: `${((n as number) / charTotal) * 100}%`,
												background: color as string,
												opacity: color === ink ? 0.75 : 1,
											}}
										/>
									))}
							</div>
							<div
								style={{
									display: "flex",
									gap: 22,
									fontSize: 19,
									color: muted,
								}}
							>
								<div style={{ display: "flex" }}>{chars.correct} correct</div>
								<div style={{ display: "flex" }}>{chars.incorrect} wrong</div>
								<div style={{ display: "flex" }}>{chars.fixed} fixed</div>
								{d.weakKeys && d.weakKeys.length > 0 && (
									<div style={{ display: "flex", gap: 6 }}>
										weak keys
										{d.weakKeys.map((k) => (
											<div
												key={k}
												style={{
													display: "flex",
													padding: "0 8px",
													border: `2px solid ${line}`,
													borderRadius: 6,
													color: ink,
													fontWeight: 700,
												}}
											>
												{k}
											</div>
										))}
									</div>
								)}
							</div>
						</div>
					)}
				</div>
				<div style={{ display: "flex", alignItems: "flex-end" }}>
					<QrPanel qr={d.qr} site={d.site} title="Can you beat it?" />
				</div>
			</div>
		</Frame>
	);
}

export type RaceCardData = {
	name: string;
	status: string;
	settings: string;
	host: string;
	racers: number;
	/** "Nov 23, 2026" for a finished race. */
	racedOn?: string | null;
	podium: { rank: number; name: string; wpm: number; accuracy: number }[];
	/** QR code (data URI) and the address it points to. */
	qr: string;
	site: string;
};

/** Width of the QR panel on every card (kept small: the result is the point). */
const QR_PANEL_WIDTH = 196;

/** QR code with a line above and the address below. */
function QrPanel({
	qr,
	title,
	site,
}: {
	qr: string;
	title: string;
	site: string;
}) {
	return (
		<div
			style={{
				display: "flex",
				flexDirection: "column",
				alignItems: "center",
				gap: 10,
				width: QR_PANEL_WIDTH,
				padding: "16px 14px",
				background: "white",
				color: ink,
				border: `2px solid ${line}`,
				borderRadius: 18,
			}}
		>
			<div
				style={{
					display: "flex",
					fontSize: 18,
					fontWeight: 700,
					textAlign: "center",
					lineHeight: 1.2,
				}}
			>
				{title}
			</div>
			{/* biome-ignore lint/performance/noImgElement: next/og renders plain img */}
			<img src={qr} width={128} height={128} alt="" />
			<div
				style={{
					display: "flex",
					fontSize: 16,
					color: accent,
					fontWeight: 700,
				}}
			>
				{site}
			</div>
		</div>
	);
}

/**
 * A race. Open lobby: an invitation with a QR code to the race itself.
 * Finished: clearly over — the top five, and a QR code to try the site.
 */
export function RaceCard(d: RaceCardData) {
	const over = d.status === "FINISHED" || d.status === "CANCELLED";
	const medal = ["#b8860b", "#8a8f98", "#a0613a"];
	const kicker = over
		? d.status === "CANCELLED"
			? "Race cancelled"
			: `Race over${d.racedOn ? ` · raced ${d.racedOn}` : ""}`
		: d.status === "WAITING"
			? "You're invited to race"
			: "Racing now";
	return (
		<Frame>
			<div style={{ display: "flex", flex: 1, gap: 40, marginTop: 30 }}>
				<div
					style={{
						display: "flex",
						flexDirection: "column",
						flex: 1,
						minWidth: 0,
					}}
				>
					<div
						style={{
							fontSize: 22,
							color: accent,
							letterSpacing: 4,
							textTransform: "uppercase",
							display: "flex",
						}}
					>
						{kicker}
					</div>
					<div
						style={{
							fontSize: over ? 60 : 76,
							fontWeight: 700,
							letterSpacing: -2,
							lineHeight: 1.05,
							marginTop: 8,
							display: "flex",
						}}
					>
						{d.name}
					</div>
					<div
						style={{
							fontSize: 24,
							color: muted,
							marginTop: 10,
							display: "flex",
						}}
					>
						{d.settings} · hosted by {d.host}
					</div>
					{over ? (
						d.podium.length > 0 ? (
							<div
								style={{
									display: "flex",
									flexDirection: "column",
									marginTop: 20,
									borderTop: `2px solid ${line}`,
								}}
							>
								{d.podium.slice(0, 5).map((p, i) => (
									<div
										key={p.rank}
										style={{
											display: "flex",
											alignItems: "center",
											gap: 18,
											fontSize: 28,
											height: 54,
											borderBottom: `2px solid ${line}`,
										}}
									>
										<div
											style={{
												width: 38,
												height: 38,
												borderRadius: 19,
												background: medal[i] ?? "#efeaea",
												color: medal[i] ? "white" : muted,
												display: "flex",
												alignItems: "center",
												justifyContent: "center",
												fontWeight: 700,
												fontSize: 20,
											}}
										>
											{p.rank}
										</div>
										<div
											style={{
												fontWeight: i === 0 ? 700 : 400,
												flex: 1,
												display: "flex",
												overflow: "hidden",
											}}
										>
											{p.name}
										</div>
										<div style={{ color: muted, display: "flex" }}>
											{p.wpm} wpm · {p.accuracy}%
										</div>
									</div>
								))}
							</div>
						) : (
							<div
								style={{
									display: "flex",
									fontSize: 30,
									color: muted,
									marginTop: 36,
								}}
							>
								{d.status === "CANCELLED"
									? "This race didn't happen."
									: "Nobody crossed the line."}
							</div>
						)
					) : (
						<div
							style={{
								display: "flex",
								alignItems: "center",
								gap: 16,
								marginTop: 40,
							}}
						>
							<div
								style={{
									background: accent,
									color: "white",
									fontSize: 32,
									fontWeight: 700,
									padding: "16px 30px",
									borderRadius: 14,
									display: "flex",
								}}
							>
								Join the race →
							</div>
							<div style={{ fontSize: 28, color: muted, display: "flex" }}>
								{d.racers} {d.racers === 1 ? "racer" : "racers"} in · no account
								needed
							</div>
						</div>
					)}
				</div>
				<div style={{ display: "flex", alignItems: "flex-end" }}>
					<QrPanel
						qr={d.qr}
						site={d.site}
						title={over ? "Try it yourself, free" : "Scan to join"}
					/>
				</div>
			</div>
		</Frame>
	);
}

/** The site's own link preview (home page and anything without a card). */
export function SiteCard() {
	return (
		<Frame>
			<div
				style={{
					display: "flex",
					flexDirection: "column",
					marginTop: "auto",
					gap: 22,
					maxWidth: 820,
				}}
			>
				<div
					style={{
						display: "flex",
						fontSize: 76,
						fontWeight: 700,
						letterSpacing: -3,
						lineHeight: 1.02,
					}}
				>
					Type faster. See exactly where you lose speed.
				</div>
				<div style={{ display: "flex", fontSize: 30, color: muted }}>
					Typing tests, practice that targets your weak keys, and live races.
				</div>
			</div>
			<div
				style={{
					display: "flex",
					gap: 14,
					marginTop: 40,
					paddingTop: 24,
					borderTop: `2px solid ${line}`,
					fontSize: 24,
					color: muted,
				}}
			>
				{["Typing test", "Adaptive", "Drills", "Lessons", "Races"].map(
					(label) => (
						<div
							key={label}
							style={{
								display: "flex",
								padding: "6px 16px",
								borderRadius: 999,
								border: `2px solid ${line}`,
							}}
						>
							{label}
						</div>
					),
				)}
			</div>
		</Frame>
	);
}

export type DailyCardData = {
	/** "Nov 24" and the year, for the date tile. */
	month: string;
	day: string;
	weekday: string;
	language: string;
	wpm: number;
	accuracy: number;
	/** Place on the day's board; null for a practice run or an unranked one. */
	rank: number | null;
	entrants: number;
	/** The first run of the day (the one that counts). */
	counted: boolean;
	streak: number;
	name?: string;
	qr: string;
	site: string;
};

/** Lucide's flame, for the streak badge (next/og draws plain SVG). */
function FlameIcon({ size, color }: { size: number; color: string }) {
	return (
		<svg
			aria-hidden="true"
			width={size}
			height={size}
			viewBox="0 0 24 24"
			fill="none"
			stroke={color}
			strokeWidth={2.4}
			strokeLinecap="round"
			strokeLinejoin="round"
		>
			<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
		</svg>
	);
}

/**
 * A daily challenge result. Dark, headed "Daily Challenge" with the day,
 * the speed big, and the streak as a flame badge, so it reads as today's
 * challenge at a glance next to ordinary result cards.
 */
export function DailyCard(d: DailyCardData) {
	const night = "#141111";
	const soft = "#a59c9b";
	const place = d.rank
		? `#${d.rank} of ${d.entrants}`
		: d.counted
			? "Unranked"
			: "Practice run";
	return (
		<div
			style={{
				width: "100%",
				height: "100%",
				display: "flex",
				flexDirection: "column",
				background: night,
				color: "white",
				padding: "46px 56px",
				fontFamily: "Geist",
				position: "relative",
			}}
		>
			<div
				style={{
					position: "absolute",
					right: 300,
					top: 0,
					bottom: 0,
					width: 120,
					display: "flex",
					gap: 16,
					transform: "skewX(-14deg)",
				}}
			>
				{[0.22, 0.12, 0.06].map((o) => (
					<div
						key={o}
						style={{ display: "flex", flex: 1, background: accent, opacity: o }}
					/>
				))}
			</div>

			{/* Brand and headline */}
			<div style={{ display: "flex", alignItems: "center", gap: 12 }}>
				<div
					style={{
						width: 34,
						height: 34,
						borderRadius: 9,
						background: accent,
						display: "flex",
						alignItems: "center",
						justifyContent: "center",
						fontSize: 22,
						fontWeight: 700,
						transform: "rotate(-8deg)",
					}}
				>
					K
				</div>
				<div style={{ display: "flex", fontSize: 24, fontWeight: 700 }}>
					keys
				</div>
			</div>
			<div
				style={{
					display: "flex",
					alignItems: "baseline",
					gap: 18,
					marginTop: 22,
				}}
			>
				<div
					style={{
						display: "flex",
						fontSize: 54,
						fontWeight: 700,
						letterSpacing: -1.5,
					}}
				>
					Daily Challenge
				</div>
				<div style={{ display: "flex", fontSize: 30, color: soft }}>
					{d.weekday}, {d.month} {d.day}
				</div>
			</div>

			<div style={{ display: "flex", flex: 1, marginTop: 18 }}>
				<div
					style={{
						display: "flex",
						flexDirection: "column",
						flex: 1,
						minWidth: 0,
					}}
				>
					<div style={{ display: "flex", fontSize: 24, color: soft }}>
						{d.name ? `${d.name} · ` : ""}
						{d.language}
					</div>
					<div style={{ display: "flex", alignItems: "flex-end", gap: 14 }}>
						<div
							style={{
								display: "flex",
								fontSize: 160,
								fontWeight: 700,
								lineHeight: 1,
								letterSpacing: -6,
							}}
						>
							{d.wpm}
						</div>
						<div
							style={{
								display: "flex",
								fontSize: 48,
								color: accent,
								fontWeight: 700,
								marginBottom: 20,
							}}
						>
							wpm
						</div>
					</div>

					<div
						style={{
							display: "flex",
							alignItems: "center",
							gap: 40,
							marginTop: "auto",
						}}
					>
						{/* The streak: the reason to come back tomorrow. */}
						<div
							style={{
								display: "flex",
								alignItems: "center",
								gap: 12,
								background: accent,
								borderRadius: 999,
								padding: "10px 26px 10px 18px",
							}}
						>
							<FlameIcon size={34} color="white" />
							<div style={{ display: "flex", fontSize: 34, fontWeight: 700 }}>
								{d.streak > 1
									? `${d.streak}-day streak`
									: d.streak === 1
										? "Day 1 of a streak"
										: "Daily streak"}
							</div>
						</div>
						{[
							["place", place],
							["accuracy", `${d.accuracy}%`],
						].map(([label, value]) => (
							<div
								key={label}
								style={{ display: "flex", flexDirection: "column" }}
							>
								<div
									style={{
										display: "flex",
										fontSize: 15,
										color: soft,
										textTransform: "uppercase",
										letterSpacing: 2,
									}}
								>
									{label}
								</div>
								<div style={{ display: "flex", fontSize: 34, fontWeight: 700 }}>
									{value}
								</div>
							</div>
						))}
					</div>
				</div>
				<div style={{ display: "flex", alignItems: "flex-end" }}>
					<QrPanel qr={d.qr} site={d.site} title="Play today's daily" />
				</div>
			</div>
		</div>
	);
}

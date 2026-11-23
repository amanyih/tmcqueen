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
	test: string;
	name?: string;
};

export function TestCard(d: TestCardData) {
	return (
		<Frame>
			<div
				style={{
					display: "flex",
					flexDirection: "column",
					marginTop: 56,
					flex: 1,
				}}
			>
				<div style={{ fontSize: 26, color: muted, display: "flex" }}>
					{d.name ? `${d.name} typed` : "Typing test"} · {d.test}
				</div>
				<div style={{ display: "flex", alignItems: "flex-end", gap: 18 }}>
					<div
						style={{
							display: "flex",
							fontSize: 220,
							fontWeight: 700,
							lineHeight: 1,
							letterSpacing: -8,
						}}
					>
						{d.wpm}
					</div>
					<div
						style={{
							display: "flex",
							fontSize: 54,
							color: accent,
							fontWeight: 700,
							marginBottom: 26,
						}}
					>
						wpm
					</div>
				</div>
				<div style={{ display: "flex", gap: 48, marginTop: 12 }}>
					{[
						["accuracy", `${d.accuracy}%`],
						...(d.raw ? [["raw", `${d.raw}`]] : []),
						...(d.consistency ? [["consistency", `${d.consistency}%`]] : []),
					].map(([label, value]) => (
						<div
							key={label}
							style={{ display: "flex", flexDirection: "column" }}
						>
							<div
								style={{
									display: "flex",
									fontSize: 22,
									color: muted,
									textTransform: "uppercase",
									letterSpacing: 3,
								}}
							>
								{label}
							</div>
							<div
								style={{
									display: "flex",
									fontSize: 48,
									fontWeight: 700,
								}}
							>
								{value}
							</div>
						</div>
					))}
				</div>
			</div>
			<div
				style={{
					display: "flex",
					borderTop: `2px solid ${line}`,
					paddingTop: 22,
					fontSize: 28,
					color: muted,
				}}
			>
				Can you beat it? Take the same test, no account needed.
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
				gap: 14,
				width: 280,
				padding: "24px 22px",
				background: "white",
				border: `2px solid ${line}`,
				borderRadius: 22,
			}}
		>
			<div
				style={{
					display: "flex",
					fontSize: 24,
					fontWeight: 700,
					textAlign: "center",
					lineHeight: 1.2,
				}}
			>
				{title}
			</div>
			{/* biome-ignore lint/performance/noImgElement: next/og renders plain img */}
			<img src={qr} width={190} height={190} alt="" />
			<div
				style={{
					display: "flex",
					fontSize: 22,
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

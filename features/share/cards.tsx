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
	podium: { rank: number; name: string; wpm: number; accuracy: number }[];
};

export function RaceCard(d: RaceCardData) {
	const done = d.status === "FINISHED" && d.podium.length > 0;
	const medal = ["#b8860b", "#8a8f98", "#a0613a"];
	return (
		<Frame>
			<div
				style={{
					display: "flex",
					flexDirection: "column",
					marginTop: 44,
					flex: 1,
				}}
			>
				<div
					style={{
						fontSize: 24,
						color: accent,
						letterSpacing: 4,
						textTransform: "uppercase",
						display: "flex",
					}}
				>
					{done
						? "Race results"
						: d.status === "WAITING"
							? "You're invited to race"
							: "Racing now"}
				</div>
				<div
					style={{
						fontSize: 76,
						fontWeight: 700,
						letterSpacing: -2,
						lineHeight: 1.05,
						marginTop: 8,
						maxWidth: 900,
						display: "flex",
					}}
				>
					{d.name}
				</div>
				<div
					style={{ fontSize: 28, color: muted, marginTop: 14, display: "flex" }}
				>
					{d.settings} · hosted by {d.host}
				</div>
				{done ? (
					<div
						style={{
							display: "flex",
							flexDirection: "column",
							gap: 10,
							marginTop: 30,
						}}
					>
						{d.podium.map((p, i) => (
							<div
								key={p.rank}
								style={{
									display: "flex",
									alignItems: "center",
									gap: 20,
									fontSize: 34,
								}}
							>
								<div
									style={{
										width: 52,
										height: 52,
										borderRadius: 26,
										background: medal[i] ?? muted,
										color: "white",
										display: "flex",
										alignItems: "center",
										justifyContent: "center",
										fontWeight: 700,
										fontSize: 26,
									}}
								>
									{p.rank}
								</div>
								<div style={{ fontWeight: 700, width: 520, display: "flex" }}>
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
		</Frame>
	);
}

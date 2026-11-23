"use client";

import { EyeOff } from "lucide-react";
import { type CSSProperties, useEffect, useState } from "react";
import { guideFor } from "@/features/shared/keyboard/guide";
import {
	type Finger,
	LAYOUTS,
	type LayoutId,
	positionOf,
} from "@/features/shared/keyboard/layouts";
import { cn } from "@/lib/utils";

type KeyCap = { id: string; label: string; width: number; char?: string };

/** Rows in key units (each row is 14.5 units wide). */
function rowsFor(layout: LayoutId): KeyCap[][] {
	const [num, top, home, bottom] = LAYOUTS[layout].rows.map((r) =>
		Array.from(r),
	);
	const keys = (chars: string[]) =>
		chars.map((c) => ({ id: c, label: c, width: 1, char: c }));
	return [
		[...keys(num), { id: "backspace", label: "back", width: 2.5 }],
		[
			{ id: "tab", label: "tab", width: 1.5 },
			...keys(top),
			{ id: "\\", label: "\\", width: 1, char: "\\" },
		],
		[
			{ id: "caps", label: "caps", width: 1.75 },
			...keys(home),
			{ id: "enter", label: "enter", width: 1.75 },
		],
		[
			{ id: "shift-left", label: "shift", width: 2.25 },
			...keys(bottom),
			{ id: "shift-right", label: "shift", width: 2.25 },
		],
		[
			{ id: "gap-left", label: "", width: 4 },
			{ id: " ", label: "", width: 6.5, char: " " },
			{ id: "gap-right", label: "", width: 4 },
		],
	];
}

const LEFT: Finger[] = ["L-pinky", "L-ring", "L-middle", "L-index"];
const RIGHT: Finger[] = ["R-index", "R-middle", "R-ring", "R-pinky"];

/** A plain line-drawn hand; the active finger is filled. */
function Hand({
	side,
	active,
}: {
	side: "left" | "right";
	active: Finger | "thumb" | null;
}) {
	// Finger capsules from the outside in (left hand: pinky → index).
	const fingers = side === "left" ? LEFT : [...RIGHT].reverse();
	const heights = [34, 46, 52, 46];
	const tops = [26, 12, 6, 12];
	const fill = (on: boolean) =>
		on ? "hsl(var(--primary))" : "hsl(var(--background))";
	const stroke = (on: boolean) =>
		on ? "hsl(var(--primary))" : "hsl(var(--muted-foreground) / 0.6)";
	const thumbOn = active === "thumb";
	return (
		<svg
			viewBox="0 0 110 118"
			className={cn("h-24 w-auto", side === "right" && "-scale-x-100")}
			aria-hidden
		>
			<title>{`${side} hand`}</title>
			{fingers.map((finger, i) => {
				const on = active === finger;
				return (
					<rect
						key={finger}
						x={10 + i * 18}
						y={tops[i]}
						width={14}
						height={heights[i] + 20}
						rx={7}
						fill={fill(on)}
						stroke={stroke(on)}
						strokeWidth={1.5}
						className="transition-[fill] duration-150"
					/>
				);
			})}
			<rect
				x={70}
				y={60}
				width={14}
				height={40}
				rx={7}
				transform="rotate(38 77 100)"
				fill={fill(thumbOn)}
				stroke={stroke(thumbOn)}
				strokeWidth={1.5}
				className="transition-[fill] duration-150"
			/>
			<rect
				x={6}
				y={56}
				width={78}
				height={56}
				rx={18}
				fill="hsl(var(--background))"
				stroke="hsl(var(--muted-foreground) / 0.6)"
				strokeWidth={1.5}
			/>
		</svg>
	);
}

/**
 * The on-screen keyboard under the practice text: the next key is filled,
 * the keys of the same finger are tinted, shift lights up on the other hand
 * for capitals, and a wrong key flashes. Hands below show the finger.
 */
export function KeyboardGuide({
	next,
	layout,
	hands,
	wrong,
	onHide,
}: {
	/** The next character to type. */
	next: string | undefined;
	/** Null when the language has no keyboard map. */
	layout: LayoutId | null;
	hands: boolean;
	/** The key just typed wrong (flashes), with a counter so repeats flash. */
	wrong: { char: string; n: number } | null;
	onHide: () => void;
}) {
	const [flash, setFlash] = useState<string | null>(null);
	useEffect(() => {
		if (!wrong || !layout) return;
		const g = guideFor(wrong.char, layout);
		setFlash(g?.key ?? null);
		const t = setTimeout(() => setFlash(null), 260);
		return () => clearTimeout(t);
	}, [wrong, layout]);

	if (!layout) {
		return (
			<p className="hidden text-center text-xs text-subtle md:block">
				No keyboard map for this language yet.
			</p>
		);
	}

	const guide = next ? guideFor(next, layout) : null;
	const finger = guide?.finger ?? null;
	const rows = rowsFor(layout);

	const tone = (cap: KeyCap) => {
		if (cap.id.startsWith("gap")) return "invisible";
		const isTarget =
			(guide &&
				cap.char !== undefined &&
				cap.char.toLowerCase() === guide.key) ||
			(guide?.shift === "left" && cap.id === "shift-left") ||
			(guide?.shift === "right" && cap.id === "shift-right");
		if (cap.char !== undefined && flash === cap.char.toLowerCase())
			return "border-error bg-error/15 text-error";
		if (isTarget)
			return "border-primary bg-primary text-primary-foreground shadow-[0_2px_0_hsl(var(--primary)/0.4)]";
		const sameFinger =
			finger &&
			finger !== "thumb" &&
			cap.char !== undefined &&
			cap.char !== " " &&
			positionOf(cap.char, layout)?.finger === finger;
		if (sameFinger)
			return "border-primary/30 bg-primary/[0.07] text-foreground";
		return cap.char === undefined
			? "bg-muted/60 text-subtle"
			: "bg-background text-muted-foreground";
	};

	return (
		<section
			aria-label="Keyboard guide"
			className="hidden flex-col items-center gap-3 md:flex"
			data-next-key={guide?.key ?? ""}
			data-finger={finger ?? ""}
		>
			<div
				className="space-y-[calc(var(--u)*0.12)] rounded-2xl border bg-card p-3"
				style={{ "--u": "clamp(1.45rem, 2.6vw, 2.35rem)" } as CSSProperties}
			>
				{rows.map((row, r) => (
					<div key={r} className="flex gap-[calc(var(--u)*0.12)]">
						{row.map((cap) => (
							<div
								key={cap.id}
								data-key={cap.char ?? cap.id}
								className={cn(
									"relative flex h-[var(--u)] items-center justify-center rounded-md border font-mono text-[calc(var(--u)*0.36)] transition-colors duration-100",
									tone(cap),
								)}
								style={{
									width: `calc(var(--u) * ${cap.width} + var(--u) * 0.12 * ${cap.width - 1})`,
								}}
							>
								{cap.label}
								{(cap.char === "f" || cap.char === "j") &&
									layout === "qwerty" && (
										<span className="absolute bottom-[12%] h-px w-[30%] bg-current opacity-60" />
									)}
							</div>
						))}
					</div>
				))}
			</div>
			{hands && (
				<div className="flex items-end gap-10" aria-hidden>
					<Hand
						side="left"
						active={
							finger === "thumb"
								? "thumb"
								: finger?.startsWith("L")
									? finger
									: guide?.shift === "left"
										? "L-pinky"
										: null
						}
					/>
					<Hand
						side="right"
						active={
							finger === "thumb"
								? "thumb"
								: finger?.startsWith("R")
									? finger
									: guide?.shift === "right"
										? "R-pinky"
										: null
						}
					/>
				</div>
			)}
			<button
				type="button"
				onClick={onHide}
				className="inline-flex items-center gap-1.5 text-xs text-subtle hover:text-foreground"
			>
				<EyeOff className="h-3.5 w-3.5" /> Hide keyboard
				<kbd className="rounded border px-1 font-mono text-[10px]">ctrl k</kbd>
			</button>
		</section>
	);
}

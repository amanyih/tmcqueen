"use client";

import { useMemo } from "react";

const COLORS = [
	"hsl(var(--primary))",
	"hsl(var(--gold))",
	"hsl(var(--foreground) / 0.7)",
	"hsl(var(--silver))",
];

/** A short, light burst of falling pieces. Hidden for reduced motion. */
export function Confetti({ pieces = 60 }: { pieces?: number }) {
	const bits = useMemo(
		() =>
			Array.from({ length: pieces }, (_, i) => ({
				id: i,
				left: Math.random() * 100,
				delay: Math.random() * 0.6,
				duration: 1.8 + Math.random() * 1.4,
				size: 5 + Math.random() * 5,
				rotate: Math.random() * 360,
				drift: (Math.random() - 0.5) * 160,
				color: COLORS[i % COLORS.length],
			})),
		[pieces],
	);
	return (
		<div
			aria-hidden
			className="pointer-events-none fixed inset-0 z-50 overflow-hidden motion-reduce:hidden"
		>
			{bits.map((b) => (
				<span
					key={b.id}
					className="absolute top-[-12px] block animate-confetti rounded-[1px]"
					style={
						{
							left: `${b.left}%`,
							width: b.size,
							height: b.size * 0.45,
							background: b.color,
							animationDelay: `${b.delay}s`,
							animationDuration: `${b.duration}s`,
							"--drift": `${b.drift}px`,
							"--spin": `${b.rotate + 540}deg`,
						} as React.CSSProperties
					}
				/>
			))}
		</div>
	);
}

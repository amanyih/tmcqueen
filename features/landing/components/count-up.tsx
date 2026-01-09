"use client";

import { animate, useInView } from "framer-motion";
import { useEffect, useRef, useState } from "react";

interface CountUpProps {
	to: number;
	from?: number;
	decimals?: number;
	duration?: number;
	suffix?: string;
}

export const CountUp = ({
	to,
	from = 0,
	decimals = 0,
	duration = 2.5,
	suffix = "",
}: CountUpProps) => {
	const [value, setValue] = useState(from);
	const nodeRef = useRef<HTMLSpanElement>(null);
	const isInView = useInView(nodeRef, { once: true, margin: "0px" });

	useEffect(() => {
		if (!isInView) return;

		const controls = animate(from, to, {
			duration,
			ease: [0.25, 1, 0.5, 1], // "Out Circ" feel
			onUpdate(v) {
				setValue(v);
			},
		});

		return () => controls.stop();
	}, [from, to, duration, isInView]);

	return (
		<span ref={nodeRef}>
			{value.toLocaleString("en-US", {
				minimumFractionDigits: decimals,
				maximumFractionDigits: decimals,
			})}
			{suffix}
		</span>
	);
};

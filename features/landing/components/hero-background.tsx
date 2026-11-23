"use client";

import { useEffect, useRef } from "react";

/**
 * The video (when on) under a dark scrim; otherwise a slow drifting glow in
 * the accent color.
 */
export const HeroBackground = ({ video }: { video: boolean }) => {
	const videoRef = useRef<HTMLVideoElement>(null);

	// Runs on every render so a freshly mounted video gets the slower rate.
	useEffect(() => {
		if (videoRef.current) videoRef.current.playbackRate = 0.8;
	});

	return (
		<div className="pointer-events-none fixed inset-0 z-0" aria-hidden>
			{video ? (
				<video
					ref={videoRef}
					autoPlay
					muted
					loop
					playsInline
					preload="auto"
					className="h-full w-full object-cover opacity-60 saturate-[0.85]"
				>
					<source src="/videos/bgv2.mp4" type="video/mp4" />
				</video>
			) : (
				<div className="h-full w-full bg-[radial-gradient(60rem_40rem_at_20%_10%,hsl(var(--primary)/0.25),transparent_60%),radial-gradient(50rem_30rem_at_90%_80%,hsl(var(--primary)/0.15),transparent_60%)]" />
			)}
			<div className="absolute inset-0 bg-gradient-to-b from-background/80 via-background/65 to-background/95" />
			<div className="absolute inset-0 animate-speed-lines opacity-25 [animation-duration:3s] [background-image:repeating-linear-gradient(90deg,transparent_0_60px,hsl(var(--primary)/0.2)_60px_61px,transparent_61px_140px)]" />
		</div>
	);
};

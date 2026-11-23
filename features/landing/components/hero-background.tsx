"use client";

import { useEffect, useRef } from "react";

/** The video, under a dark scrim and vignette so everything on top reads. */
export const HeroBackground = () => {
	const videoRef = useRef<HTMLVideoElement>(null);

	useEffect(() => {
		if (videoRef.current) videoRef.current.playbackRate = 0.8;
	}, []);

	return (
		<div className="pointer-events-none fixed inset-0 z-0" aria-hidden>
			<video
				ref={videoRef}
				autoPlay
				muted
				loop
				playsInline
				preload="auto"
				className="h-full w-full object-cover opacity-70 saturate-[0.85]"
			>
				<source src="/videos/bgv2.mp4" type="video/mp4" />
			</video>
			<div className="absolute inset-0 bg-gradient-to-b from-black/75 via-black/55 to-black/90" />
			<div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(0,0,0,0.65)_100%)]" />
		</div>
	);
};

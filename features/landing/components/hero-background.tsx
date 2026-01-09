"use client";

import { useEffect, useRef } from "react";

export const HeroBackground = () => {
	const videoRef = useRef<HTMLVideoElement>(null);

	// Video playback handling
	useEffect(() => {
		if (videoRef.current) {
			videoRef.current.playbackRate = 0.8; // Slightly cinematic slow-mo
		}
	}, []);

	return (
		<div className="absolute inset-0 z-0">
			<video
				ref={videoRef}
				autoPlay
				muted
				loop
				playsInline
				preload="auto"
				className="w-full h-full object-cover opacity-80 contrast-[1.2]"
			>
				<source src="/videos/bgv2.mp4" type="video/mp4" />
			</video>
		</div>
	);
};

export const LandingFooter = () => {
	return (
		<footer className="absolute bottom-8 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-4">
			<p className="text-[9px] text-white/30 uppercase tracking-[0.2em] font-medium">
				&copy; {new Date().getFullYear()} Typing McQueen
			</p>
		</footer>
	);
};

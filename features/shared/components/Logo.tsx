import Image from "next/image";
import Link from "next/link";

export function Logo({ className: _className }: { className?: string }) {
	return (
		<Link href="/" aria-label="Home">
			<div className={`flex items-center space-x-2 `}>
				<Image
					src="/images/95.png"
					alt=""
					width={40}
					height={40}
					priority
					className="w-10 h-10 object-contain hover:scale-110 transition-transform duration-300"
				/>

				<span className="hidden text-3xl font-bold tracking-tight sm:inline lg:text-4xl bg-gradient-to-r from-primary via-accent to-secondary text-transparent bg-clip-text">
					McQueen
				</span>
			</div>
		</Link>
	);
}

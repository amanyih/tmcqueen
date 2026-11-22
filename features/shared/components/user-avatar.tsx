import {
	Bird,
	CarFront,
	Crown,
	Flag,
	Flame,
	Gauge,
	Ghost,
	Keyboard,
	type LucideIcon,
	Mountain,
	Orbit,
	Rocket,
	Star,
	Sun,
	Trophy,
	Waves,
	Zap,
} from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

/** Built-in avatars: two-stop gradients (stored as `preset:<name>`). */
export const AVATAR_PRESETS: Record<string, [string, string]> = {
	ember: ["#ff5a36", "#ffb347"],
	ocean: ["#1e6bff", "#38d6ff"],
	forest: ["#0f8a5f", "#8be36b"],
	dusk: ["#7b4dff", "#ff5fa2"],
	sunrise: ["#ff8a00", "#ffe066"],
	slate: ["#334155", "#94a3b8"],
	mint: ["#00b894", "#b8f7d4"],
	grape: ["#5b2a86", "#b86bff"],
	sand: ["#c08a4b", "#f3dcae"],
	night: ["#0b1026", "#3b4a8f"],
	lagoon: ["#008c9e", "#7ef0e6"],
	rose: ["#c2185b", "#ffb3c7"],
};

/** Icon avatars on their own gradients (also stored as `preset:<name>`). */
export const AVATAR_ICONS: Record<
	string,
	{ icon: LucideIcon; colors: [string, string]; label: string }
> = {
	car: { icon: CarFront, colors: ["#e11d48", "#fb923c"], label: "Race car" },
	flag: { icon: Flag, colors: ["#111827", "#6b7280"], label: "Checkered flag" },
	bolt: { icon: Zap, colors: ["#f59e0b", "#fde047"], label: "Lightning bolt" },
	rocket: { icon: Rocket, colors: ["#4f46e5", "#22d3ee"], label: "Rocket" },
	keycap: { icon: Keyboard, colors: ["#0f766e", "#5eead4"], label: "Keycap" },
	flame: { icon: Flame, colors: ["#dc2626", "#f97316"], label: "Flame" },
	crown: { icon: Crown, colors: ["#a16207", "#facc15"], label: "Crown" },
	star: { icon: Star, colors: ["#7c3aed", "#f0abfc"], label: "Star" },
	ghost: { icon: Ghost, colors: ["#334155", "#a5b4fc"], label: "Ghost" },
	gauge: { icon: Gauge, colors: ["#be123c", "#fda4af"], label: "Speedometer" },
	trophy: { icon: Trophy, colors: ["#b45309", "#fcd34d"], label: "Trophy" },
	planet: { icon: Orbit, colors: ["#1e3a8a", "#818cf8"], label: "Planet" },
	peak: { icon: Mountain, colors: ["#065f46", "#6ee7b7"], label: "Mountain" },
	wave: { icon: Waves, colors: ["#0369a1", "#7dd3fc"], label: "Wave" },
	bird: { icon: Bird, colors: ["#15803d", "#bef264"], label: "Bird" },
	sun: { icon: Sun, colors: ["#c2410c", "#fde68a"], label: "Sun" },
};

/** Every built-in avatar: gradients first, then icons. */
export const AVATAR_KEYS = [
	...Object.keys(AVATAR_PRESETS),
	...Object.keys(AVATAR_ICONS),
];

export function initialsOf(name: string) {
	return (
		name
			.split(/[\s@._-]+/)
			.filter(Boolean)
			.slice(0, 2)
			.map((part) => part[0]?.toUpperCase())
			.join("") || "?"
	);
}

/**
 * A user's avatar: an uploaded image URL, a built-in gradient preset, or
 * their initials.
 */
export function UserAvatar({
	name,
	avatar,
	className,
}: {
	name: string;
	avatar?: string | null;
	className?: string;
}) {
	const presetKey = avatar?.startsWith("preset:")
		? avatar.slice("preset:".length)
		: undefined;
	const icon = presetKey ? AVATAR_ICONS[presetKey] : undefined;
	const preset = presetKey
		? (icon?.colors ?? AVATAR_PRESETS[presetKey])
		: undefined;
	const Icon = icon?.icon;
	return (
		<Avatar className={cn("h-8 w-8", className)}>
			{avatar && !preset && <AvatarImage src={avatar} alt={name} />}
			<AvatarFallback
				className={cn("text-xs font-semibold", preset && "text-white")}
				style={
					preset
						? {
								background: `linear-gradient(135deg, ${preset[0]}, ${preset[1]})`,
								textShadow: "0 1px 2px rgba(0,0,0,0.25)",
							}
						: undefined
				}
			>
				{Icon ? (
					<Icon className="h-[55%] w-[55%]" aria-hidden strokeWidth={2.25} />
				) : (
					initialsOf(name)
				)}
			</AvatarFallback>
		</Avatar>
	);
}

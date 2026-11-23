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
	const preset = avatar?.startsWith("preset:")
		? AVATAR_PRESETS[avatar.slice("preset:".length)]
		: undefined;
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
				{initialsOf(name)}
			</AvatarFallback>
		</Avatar>
	);
}

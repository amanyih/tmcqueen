import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import type { RaceProfile } from "../types";

export function RacerAvatar({
	racer,
	className,
}: {
	racer: Pick<RaceProfile, "displayName" | "avatar">;
	className?: string;
}) {
	return (
		<Avatar className={cn("h-8 w-8", className)}>
			<AvatarImage src={racer.avatar || undefined} alt={racer.displayName} />
			<AvatarFallback className="text-xs">
				{racer.displayName.slice(0, 2).toUpperCase()}
			</AvatarFallback>
		</Avatar>
	);
}

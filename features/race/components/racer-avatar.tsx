import { UserAvatar } from "@/features/shared/components/user-avatar";
import type { RaceProfile } from "../types";

export function RacerAvatar({
	racer,
	className,
}: {
	racer: Pick<RaceProfile, "displayName" | "avatar">;
	className?: string;
}) {
	return (
		<UserAvatar
			name={racer.displayName}
			avatar={racer.avatar}
			className={className}
		/>
	);
}

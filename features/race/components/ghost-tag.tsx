import { Ghost } from "lucide-react";
import { cn } from "@/lib/utils";

/** Marks a racer as a ghost: a replay of a real run, not someone live. */
export function GhostTag({ className }: { className?: string }) {
	return (
		<span
			title="A replay of this typist's real run. Ghosts can't win."
			className={cn(
				"inline-flex shrink-0 items-center gap-0.5 rounded bg-muted px-1 py-px text-[10px] uppercase tracking-wider text-subtle",
				className,
			)}
		>
			<Ghost className="h-3 w-3" aria-hidden />
			ghost
		</span>
	);
}

/** "Mia" or "Mia's ghost", for messages. */
export function racerLabel(racer: { displayName: string; ghost?: boolean }) {
	return racer.ghost ? `${racer.displayName}'s ghost` : racer.displayName;
}

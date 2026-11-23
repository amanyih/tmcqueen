import { Flag, WifiOff } from "lucide-react";
import { cn } from "@/lib/utils";
import type { RaceParticipant, RaceProgressEvent } from "../types";
import { RacerAvatar } from "./racer-avatar";

type Props = {
	participants: RaceParticipant[];
	progress: Record<string, RaceProgressEvent>;
	textLength: number;
	meId?: string;
};

/** One lane per racer showing live position and speed. */
export function RaceTrack({ participants, progress, textLength, meId }: Props) {
	return (
		<ul className="space-y-3" aria-label="Race track">
			{participants.map((racer) => {
				const live = progress[racer.id];
				const position = racer.finished
					? textLength
					: (live?.position ?? racer.position);
				const wpm = live?.wpm ?? racer.wpm;
				const percent = textLength
					? Math.min(100, (position / textLength) * 100)
					: 0;
				return (
					<li
						key={racer.id}
						className="flex items-center gap-3"
						data-testid={`lane-${racer.displayName}`}
					>
						<RacerAvatar racer={racer} />
						<div className="flex-1 space-y-1">
							<div className="flex items-center justify-between text-sm">
								<span
									className={cn(
										"font-medium",
										racer.id === meId && "text-primary",
									)}
								>
									{racer.displayName}
									{racer.id === meId && " (you)"}
									{!racer.connected && (
										<WifiOff
											className="ml-2 inline h-3 w-3 text-muted-foreground"
											aria-label="disconnected"
										/>
									)}
								</span>
								<span className="tabular-nums text-muted-foreground">
									{Math.round(wpm)} wpm
								</span>
							</div>
							<div className="relative h-2 rounded-full bg-muted">
								<div
									className={cn(
										"absolute inset-y-0 left-0 rounded-full transition-[width] duration-200",
										racer.finished ? "bg-success" : "bg-primary",
									)}
									style={{ width: `${percent}%` }}
									role="progressbar"
									aria-valuenow={Math.round(percent)}
									aria-valuemin={0}
									aria-valuemax={100}
									aria-label={`${racer.displayName} progress`}
								/>
							</div>
						</div>
						<Flag
							className={cn(
								"h-4 w-4",
								racer.finished ? "text-success" : "text-muted-foreground/40",
							)}
						/>
					</li>
				);
			})}
		</ul>
	);
}

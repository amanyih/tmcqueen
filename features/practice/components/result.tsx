"use client";

import {
	Activity,
	CheckCircle,
	Clock,
	CloudOff,
	CloudUpload,
	Gauge,
	Loader2,
	Target,
	Zap,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { AnalysisType } from "@/types";

export type SaveState = "saving" | "saved" | "failed" | "guest";

type Props = {
	analysisResult: AnalysisType;
	/** Resolves when the result has been stored (or failed to be). */
	save: Promise<SaveState> | SaveState;
};

function Stat({
	icon,
	label,
	value,
	big,
}: {
	icon: React.ReactNode;
	label: string;
	value: string;
	big?: boolean;
}) {
	return (
		<div className="flex flex-col items-center gap-1 rounded-lg bg-muted/40 p-3">
			<span className="flex items-center gap-1 text-xs font-medium uppercase tracking-wide text-muted-foreground">
				{icon}
				{label}
			</span>
			<span
				className={
					big ? "text-4xl font-bold text-primary" : "text-xl font-semibold"
				}
			>
				{value}
			</span>
		</div>
	);
}

function SaveStatus({ save }: { save: Props["save"] }) {
	const [state, setState] = useState<SaveState>(
		typeof save === "string" ? save : "saving",
	);
	useEffect(() => {
		if (typeof save === "string") return;
		let active = true;
		save.then((s) => active && setState(s));
		return () => {
			active = false;
		};
	}, [save]);

	const content = {
		saving: [
			<Loader2 key="i" className="h-4 w-4 animate-spin" />,
			"Saving result...",
		],
		saved: [
			<CloudUpload key="i" className="h-4 w-4 text-success" />,
			"Saved to your profile.",
		],
		failed: [
			<CloudOff key="i" className="h-4 w-4 text-destructive" />,
			"Could not save this result.",
		],
		guest: [<CloudOff key="i" className="h-4 w-4" />, null],
	}[state];

	return (
		<p className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
			{content[0]}
			{state === "guest" ? (
				<span>
					<Link
						href="/login?callbackURL=/typing/practice"
						className="underline text-foreground"
					>
						Log in
					</Link>{" "}
					or{" "}
					<Link
						href="/signup?callbackURL=/typing/practice"
						className="underline text-foreground"
					>
						sign up
					</Link>{" "}
					to save this result.
				</span>
			) : (
				content[1]
			)}
		</p>
	);
}

export function Result({ analysisResult, save }: Props) {
	const { wpm, rawWpm, accuracy, consistency, testType, timeTaken } =
		analysisResult;

	return (
		<div className="space-y-4">
			<div className="grid grid-cols-2 gap-3">
				<Stat
					icon={<Gauge className="h-3 w-3" />}
					label="WPM"
					value={String(Math.round(wpm))}
					big
				/>
				<Stat
					icon={<CheckCircle className="h-3 w-3" />}
					label="Accuracy"
					value={`${Math.round(accuracy)}%`}
					big
				/>
				<Stat
					icon={<Zap className="h-3 w-3" />}
					label="Raw"
					value={String(Math.round(rawWpm))}
				/>
				<Stat
					icon={<Activity className="h-3 w-3" />}
					label="Consistency"
					value={`${Math.round(consistency)}%`}
				/>
				<Stat
					icon={<Clock className="h-3 w-3" />}
					label="Time"
					value={`${Math.round((timeTaken ?? 0) / 1000)}s`}
				/>
				<Stat
					icon={<Target className="h-3 w-3" />}
					label="Characters"
					value={`${analysisResult.correctCharacters}/${analysisResult.incorrectCharacters}`}
				/>
			</div>
			{testType && (
				<p className="text-center text-xs uppercase tracking-wide text-muted-foreground">
					{testType}
				</p>
			)}
			<SaveStatus save={save} />
		</div>
	);
}

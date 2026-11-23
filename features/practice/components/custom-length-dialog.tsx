"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Segmented } from "@/features/shared/components/choice";
import type { ModeType } from "@/types";
import { formatLength, isValidSubMode, subModeRange } from "../search-params";

const QUICK: Record<ModeType, number[]> = {
	time: [300, 600, 1800, 3600],
	words: [200, 300, 500, 1000],
};

/**
 * Any length, not just the presets: minutes or seconds for timed tests,
 * a word count for fixed-distance ones.
 */
export function CustomLengthDialog({
	open,
	onOpenChange,
	mode: initialMode,
	value,
	onSave,
}: {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	mode: ModeType;
	value: number;
	onSave: (mode: ModeType, subMode: number) => void;
}) {
	const [mode, setMode] = useState<ModeType>(initialMode);
	const [unit, setUnit] = useState<"min" | "sec">("min");
	const [raw, setRaw] = useState("");

	useEffect(() => {
		if (!open) return;
		setMode(initialMode);
		if (initialMode === "time" && value % 60 === 0 && value >= 60) {
			setUnit("min");
			setRaw(String(value / 60));
		} else {
			setUnit(initialMode === "time" ? "sec" : "min");
			setRaw(String(value));
		}
	}, [open, initialMode, value]);

	const amount = Number(raw);
	const subMode =
		mode === "time" && unit === "min" ? Math.round(amount * 60) : amount;
	const valid = raw !== "" && isValidSubMode(mode, subMode);
	const range = subModeRange[mode];

	return (
		<Dialog open={open} onOpenChange={onOpenChange}>
			<DialogContent className="sm:max-w-md">
				<form
					className="space-y-5"
					onSubmit={(e) => {
						e.preventDefault();
						if (!valid) return;
						onSave(mode, subMode);
						onOpenChange(false);
					}}
				>
					<DialogHeader>
						<DialogTitle>Custom length</DialogTitle>
						<DialogDescription>
							Type against the clock for up to an hour, or set a distance of up
							to 1,000 words.
						</DialogDescription>
					</DialogHeader>

					<Segmented
						label="Test type"
						value={mode}
						options={[
							{ value: "time" as ModeType, label: "Against the clock" },
							{ value: "words" as ModeType, label: "Fixed distance" },
						]}
						onChange={(m) => {
							setMode(m);
							setUnit(m === "time" ? "min" : "min");
							setRaw(m === "time" ? "5" : "200");
						}}
					/>

					<div className="flex flex-wrap gap-2">
						{QUICK[mode].map((q) => (
							<Button
								key={q}
								type="button"
								size="sm"
								variant={subMode === q ? "secondary" : "outline"}
								onClick={() => {
									if (mode === "time") {
										setUnit("min");
										setRaw(String(q / 60));
									} else setRaw(String(q));
								}}
							>
								{formatLength(mode, q)}
							</Button>
						))}
					</div>

					<div className="flex items-end gap-2">
						<div className="flex-1 space-y-1.5">
							<label
								htmlFor="custom-length"
								className="text-sm text-muted-foreground"
							>
								{mode === "time" ? "Duration" : "Words"}
							</label>
							<Input
								id="custom-length"
								type="number"
								inputMode="numeric"
								min={1}
								step={mode === "time" && unit === "min" ? 0.5 : 1}
								value={raw}
								onChange={(e) => setRaw(e.target.value)}
								autoFocus
							/>
						</div>
						{mode === "time" && (
							<Segmented
								label="Unit"
								value={unit}
								options={[
									{ value: "min" as const, label: "minutes" },
									{ value: "sec" as const, label: "seconds" },
								]}
								onChange={(u) => {
									if (u === unit || !raw) return setUnit(u);
									setRaw(
										String(u === "sec" ? Math.round(amount * 60) : amount / 60),
									);
									setUnit(u);
								}}
							/>
						)}
					</div>
					<p
						className={
							valid
								? "text-xs text-muted-foreground"
								: "text-xs text-destructive"
						}
					>
						{valid
							? `That's ${formatLength(mode, subMode)}.`
							: mode === "time"
								? `Between ${range.min} seconds and ${range.max / 60} minutes.`
								: `Between ${range.min} and ${range.max} words.`}
					</p>

					<DialogFooter>
						<Button type="submit" disabled={!valid}>
							Use this length
						</Button>
					</DialogFooter>
				</form>
			</DialogContent>
		</Dialog>
	);
}

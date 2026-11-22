"use client";
import { AtSign, Clock, Hash, Type } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { LanguagePicker } from "@/features/shared/components";
import { usePracticeParams } from "@/hooks/use-practice-params";
import type { ControlPanelOptionType, ModeType, SubModeType } from "@/types";
import { subModesByMode } from "../search-params";
import { ControlPanelOption } from "./control-panel-option";

const extras: ControlPanelOptionType[] = [
	{ label: "Punctuation", value: "punctuation", icon: <AtSign size={14} /> },
	{ label: "Numbers", value: "numbers", icon: <Hash size={14} /> },
];

const modes: ControlPanelOptionType[] = [
	{ label: "Time", value: "time", icon: <Clock size={14} /> },
	{ label: "Words", value: "words", icon: <Type size={14} /> },
];

export function ControlPanel() {
	const [params, setParams] = usePracticeParams();

	const subModes: ControlPanelOptionType[] = subModesByMode[params.mode].map(
		(value) => ({ label: String(value), value: String(value) }),
	);

	return (
		<div className="flex flex-wrap items-center justify-center gap-x-1 gap-y-1 rounded-xl bg-surface px-2 py-1">
			<ControlPanelOption
				type="multiple"
				items={extras}
				onSelect={(value) => {
					// Only send the toggle that changed: the group reports its whole
					// selection, which may lag behind a just-made, uncommitted change.
					const values = Array.isArray(value) ? value : [value];
					for (const key of ["punctuation", "numbers"] as const) {
						if (values.includes(key) !== params[key]) {
							setParams({ [key]: values.includes(key) });
						}
					}
				}}
				value={[
					...(params.punctuation ? ["punctuation"] : []),
					...(params.numbers ? ["numbers"] : []),
				]}
			/>

			<Separator orientation="vertical" className="mx-1 hidden h-4 md:block" />

			<ControlPanelOption
				type="single"
				items={modes}
				onSelect={(value) => {
					// Re-clicking the active toggle yields "" — keep the current mode.
					if (value) setParams({ mode: value as ModeType });
				}}
				value={params.mode}
			/>

			<Separator orientation="vertical" className="mx-1 hidden h-4 md:block" />

			<ControlPanelOption
				type="single"
				items={subModes}
				onSelect={(value) => {
					if (value) {
						setParams({
							subMode: Number.parseInt(value as string, 10) as SubModeType,
						});
					}
				}}
				value={String(params.subMode)}
			/>

			<Separator orientation="vertical" className="mx-1 hidden h-4 md:block" />

			<LanguagePicker
				value={params.language}
				setValue={(language) => setParams({ language })}
			/>
		</div>
	);
}

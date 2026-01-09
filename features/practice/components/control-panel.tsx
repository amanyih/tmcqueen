"use client";
import { Bold } from "lucide-react";
import { useQueryState } from "nuqs";
import { Separator } from "@/components/ui/separator";
import { LanguagePicker } from "@/features/shared/components";
import type { ControlPanelOptionType, ModeType, SubModeType } from "@/types";
import { practiceSearchParams } from "../search-params";
import { ControlPanelOption } from "./control-panel-option";

export function ControlPanel(): JSX.Element {
	const [mode, setMode] = useQueryState("mode", practiceSearchParams.mode);
	const [subMode, setSubMode] = useQueryState(
		"subMode",
		practiceSearchParams.subMode,
	);
	const [punctuation, setPunctuation] = useQueryState(
		"punctuation",
		practiceSearchParams.punctuation,
	);
	const [numbers, setNumbers] = useQueryState(
		"numbers",
		practiceSearchParams.numbers,
	);
	const [language, setLanguage] = useQueryState(
		"language",
		practiceSearchParams.language,
	);

	const extraCharacters: ControlPanelOptionType[] = [
		{ label: "Punctuation", value: "punctuation", icon: <Bold size={18} /> },
		{ label: "Numbers", value: "numbers", icon: <Bold size={18} /> },
	];

	const modes: ControlPanelOptionType[] = [
		{ label: "Time", value: "time", icon: <Bold size={18} /> },
		{ label: "Text", value: "text", icon: <Bold size={18} /> },
	];

	const timeOptions: ControlPanelOptionType[] = [
		{ label: "15", value: "15" },
		{ label: "30", value: "30" },
		{ label: "60", value: "60" },
	];

	const textOptions: ControlPanelOptionType[] = [
		{ label: "25", value: "25" },
		{ label: "50", value: "50" },
		{ label: "100", value: "100" },
	];

	return (
		<div className="flex items-center justify-center gap-3 p-3 rounded-full bg-white dark:bg-gray-900 shadow-md border border-gray-300 dark:border-gray-700 scale-[0.8]">
			<ControlPanelOption
				type="multiple"
				items={extraCharacters}
				onSelect={(value: string | string[]) => {
					const values = Array.isArray(value) ? value : [value];
					setNumbers(values.includes("numbers") || null);
					setPunctuation(values.includes("punctuation") || null);
				}}
				value={[
					...(punctuation ? ["punctuation"] : []),
					...(numbers ? ["numbers"] : []),
				]}
			/>

			<Separator
				orientation="vertical"
				className="bg-gray-300 dark:bg-gray-700 h-6"
			/>

			<ControlPanelOption
				type="single"
				items={modes}
				onSelect={(value: string | string[]) => {
					const selectedValue = Array.isArray(value) ? value[0] : value;
					setMode(selectedValue as ModeType);
					// Default submodes when switching mode
					setSubMode(selectedValue === "time" ? 30 : 25);
				}}
				value={mode}
			/>

			<Separator
				orientation="vertical"
				className="bg-gray-300 dark:bg-gray-700 h-6"
			/>

			<ControlPanelOption
				type="single"
				items={mode === "time" ? timeOptions : textOptions}
				onSelect={(value: string | string[]) => {
					const selectedValue = Array.isArray(value) ? value[0] : value;
					setSubMode(parseInt(selectedValue, 10) as SubModeType);
				}}
				value={subMode.toString()}
			/>

			<LanguagePicker value={language} setValue={setLanguage} />
		</div>
	);
}

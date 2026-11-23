import type { LayoutId } from "@/features/shared/keyboard/layouts";
import registry from "./languages.json";

export type LanguageInfo = {
	id: string;
	code: string;
	name: string;
	nativeName: string;
	dir: "ltr" | "rtl";
	script: string;
	/** Default physical layout for finger stats; null for non-Latin scripts. */
	layout: LayoutId | null;
	file: string;
};

/** Every language Keys supports (shared with the race server). */
export const LANGUAGES = registry as LanguageInfo[];

const byId = new Map(LANGUAGES.map((l) => [l.id, l]));

export function languageInfo(id: string): LanguageInfo {
	return byId.get(id) ?? LANGUAGES[0];
}

export function isLanguage(id: string | null | undefined): id is string {
	return !!id && byId.has(id);
}

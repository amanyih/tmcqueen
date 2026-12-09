import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LANGUAGES, languageInfo } from "./languages";

const root = join(__dirname, "../..");

describe("language registry", () => {
	it("has unique ids and codes", () => {
		expect(new Set(LANGUAGES.map((l) => l.id)).size).toBe(LANGUAGES.length);
		expect(new Set(LANGUAGES.map((l) => l.code)).size).toBe(LANGUAGES.length);
	});

	it("falls back to English for unknown ids", () => {
		expect(languageInfo("klingon").id).toBe("english");
		expect(languageInfo("arabic").dir).toBe("rtl");
	});

	it.each(LANGUAGES.map((l) => [l.id, l.file]))(
		"%s has a usable word list",
		(_, file) => {
			const { words } = JSON.parse(
				readFileSync(join(root, "public/static", file), "utf8"),
			) as { words: string[] };
			expect(words.length).toBeGreaterThan(100);
			expect(words.every((w) => w.trim() && !/\s/.test(w.trim()))).toBe(true);
		},
	);

	it("matches the race server's copy", () => {
		let hudson: string;
		try {
			hudson = readFileSync(
				join(root, "../hudson/src/shared/languages.json"),
				"utf8",
			);
		} catch {
			return; // hudson not checked out next to this repo
		}
		expect(JSON.parse(hudson)).toEqual(LANGUAGES);
	});
});

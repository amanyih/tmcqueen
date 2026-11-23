import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
	describeRace,
	levelOf,
	RACE_TEMPLATES,
	RULE_ORDER,
	templateName,
	WIN_RULES,
} from "./rules";

describe("race rules and templates", () => {
	it("describes every win rule", () => {
		expect(RULE_ORDER).toHaveLength(4);
		for (const id of RULE_ORDER) expect(WIN_RULES[id].label).toBeTruthy();
	});

	it("names templates and falls back to Custom", () => {
		expect(templateName("photo-finish")).toBe("Photo Finish");
		expect(templateName("nope")).toBe("Custom");
		expect(templateName(null)).toBe("Custom");
	});

	it("summarises a race's setup", () => {
		expect(
			describeRace({
				subMode: 40,
				language: "english",
				hasPunctuation: true,
				hasNumbers: true,
			}),
		).toBe("40 words · English · punctuation · numbers");
	});

	it("levels up on the profile XP curve", () => {
		expect(levelOf(0)).toBe(1);
		expect(levelOf(249)).toBe(1);
		expect(levelOf(250)).toBe(2);
		expect(levelOf(750)).toBe(3);
	});

	it("matches the race server's templates", () => {
		let source: string;
		try {
			source = readFileSync(
				join(__dirname, "../../../hudson/src/race/race-templates.ts"),
				"utf8",
			);
		} catch {
			return; // hudson isn't checked out next to the web app
		}
		for (const t of RACE_TEMPLATES) {
			const block = source.match(new RegExp(`'?${t.id}'?: \\{([^}]*)\\}`))?.[1];
			expect(block, t.id).toBeDefined();
			expect(block).toContain(`name: '${t.name}'`);
			expect(block).toContain(`subMode: ${t.subMode},`);
			expect(block).toContain(`hasPunctuation: ${t.hasPunctuation},`);
			expect(block).toContain(`hasNumbers: ${t.hasNumbers},`);
			expect(block).toContain(`winRule: '${t.winRule}',`);
			expect(block).toContain(`minAccuracy: ${t.minAccuracy},`);
		}
		expect(source.match(/^ {2}'?[a-z-]+'?: \{/gm)).toHaveLength(
			RACE_TEMPLATES.length,
		);
	});
});

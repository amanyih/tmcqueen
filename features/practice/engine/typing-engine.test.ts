import { describe, expect, it } from "vitest";
import {
	appendWords,
	backspace,
	completedWordCount,
	createEngine,
	deleteWord,
	typeChar,
	typedText,
} from "./typing-engine";

const typeAll = (text: string, start = createEngine(["hi", "yo"])) =>
	Array.from(text).reduce((s, ch, i) => typeChar(s, ch, 1000 + i * 100), start);

describe("typing engine", () => {
	it("marks letters, advances across words and finishes", () => {
		const state = typeAll("hi yo");
		expect(state.finishedAt).toBe(1400);
		expect(state.startedAt).toBe(1000);
		expect(completedWordCount(state)).toBe(2);
		expect(state.keystrokes.every((k) => k.correct)).toBe(true);
	});

	it("records mistakes and the actual typed text", () => {
		const state = typeAll("hx");
		expect(state.words[0].letters[1]).toMatchObject({
			status: "incorrect",
			typed: "x",
		});
		expect(typedText(state)).toBe("hx");
		expect(state.wordIndex).toBe(1);
	});

	it("does not mutate previous states", () => {
		const before = typeAll("h");
		typeChar(before, "i", 5000);
		expect(before.words[0].letters[1].status).toBe("pending");
	});

	it("backspaces across word boundaries", () => {
		let state = typeAll("hi ");
		state = backspace(state);
		expect(state.wordIndex).toBe(1);
		expect(state.letterIndex).toBe(0);
		state = backspace(state);
		expect(state.wordIndex).toBe(0);
		expect(state.letterIndex).toBe(1);
		expect(state.words[0].letters[1].status).toBe("pending");
		expect(backspace(createEngine(["a"]))).toEqual(createEngine(["a"]));
	});

	it("appends more words with a separating space", () => {
		const state = appendWords(createEngine(["a"]), ["b"]);
		expect(
			state.words.map((w) => w.letters.map((l) => l.char).join("")),
		).toEqual(["a", " ", "b"]);
	});

	it("handles non-latin characters (Amharic)", () => {
		const state = typeAll("ሰላም", createEngine(["ሰላም"]));
		expect(state.finishedAt).not.toBeNull();
		expect(state.keystrokes).toHaveLength(3);
	});

	it("types Hindi one code point at a time, the way keyboards send it", () => {
		const word = "नमस्ते"; // न म स ् त े
		const state = typeAll(word, createEngine([word]));
		expect(state.finishedAt).not.toBeNull();
		expect(state.keystrokes).toHaveLength(Array.from(word).length);
		expect(state.keystrokes.every((k) => k.correct)).toBe(true);
	});

	it("types Arabic (right-to-left) in logical order", () => {
		const state = typeAll("سلام عليكم", createEngine(["سلام", "عليكم"]));
		expect(state.finishedAt).not.toBeNull();
		expect(typedText(state)).toBe("سلام عليكم");
		expect(completedWordCount(state)).toBe(2);
	});
});

describe("caretPosition", () => {
	it("counts characters before the caret, including spaces", async () => {
		const { caretPosition } = await import("./typing-engine");
		expect(caretPosition(createEngine(["hi", "yo"]))).toBe(0);
		expect(caretPosition(typeAll("hi y"))).toBe(4);
		expect(caretPosition(typeAll("hi yo"))).toBe(5);
	});
});

describe("strict mode (races)", () => {
	it("records mistakes but waits for the right key", () => {
		let state = createEngine(["hi"], { strict: true });
		state = typeChar(state, "x", 1000);
		expect(state.letterIndex).toBe(0);
		expect(state.words[0].letters[0]).toMatchObject({
			status: "incorrect",
			typed: "x",
		});
		state = typeChar(state, "h", 1100);
		state = typeChar(state, "i", 1200);
		expect(state.finishedAt).toBe(1200);
		expect(typedText(state)).toBe("hi");
		expect(state.keystrokes.filter((k) => !k.correct)).toHaveLength(1);
	});
});

describe("ctrl+backspace (delete word)", () => {
	const at = (text: string) =>
		Array.from(text).reduce(
			(s, ch, i) => typeChar(s, ch, 1000 + i * 100),
			createEngine(["hello", "big", "world"]),
		);

	it("deletes back to the start of the current word", () => {
		const state = deleteWord(at("hello bi"));
		expect(state.wordIndex).toBe(2);
		expect(state.letterIndex).toBe(0);
		expect(state.words[2].letters.every((l) => l.status === "pending")).toBe(
			true,
		);
		expect(typedText(state)).toBe("hello ");
	});

	it("at a word start, deletes the previous word and its space", () => {
		const state = deleteWord(at("hello "));
		expect([state.wordIndex, state.letterIndex]).toEqual([0, 0]);
		expect(typedText(state)).toBe("");
	});

	it("does nothing at the very beginning", () => {
		const start = createEngine(["hi"]);
		expect(deleteWord(start)).toBe(start);
	});

	it("records the latency and position of each keystroke", () => {
		const state = at("hel");
		expect(state.keystrokes.map((k) => [k.index, k.latency])).toEqual([
			[0, null],
			[1, 100],
			[2, 100],
		]);
	});
});

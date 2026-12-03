import { expect, type Page } from "@playwright/test";

/** The practice page: the text, its settings, the rails and the lap report. */
export class PracticePage {
	readonly input;
	readonly test;
	readonly words;
	readonly results;
	readonly modes;
	readonly length;
	readonly language;
	readonly punctuation;
	readonly numbers;
	readonly guide;
	readonly progress;
	readonly today;
	readonly session;
	readonly coaching;

	constructor(readonly page: Page) {
		this.input = page.getByLabel("Typing practice input");
		this.test = page
			.getByRole("region", { name: "Typing test" })
			.filter({ has: this.input });
		this.words = page.locator("[data-word]");
		this.results = page.getByRole("region", { name: "Test results" });
		this.modes = page.getByRole("navigation", { name: "Practice modes" });
		this.length = page.getByRole("button", { name: "Test length" });
		this.language = page.getByRole("button", { name: "Language", exact: true });
		this.punctuation = page.getByRole("button", {
			name: "Punctuation",
			exact: true,
		});
		this.numbers = page.getByRole("button", { name: "Numbers", exact: true });
		this.guide = page.getByRole("region", { name: "Keyboard guide" });
		this.progress = page.getByRole("progressbar", { name: "Test progress" });
		this.today = page.getByRole("region", { name: "Today" });
		this.session = page.getByRole("complementary", { name: "Coaching" });
		this.coaching = page.getByRole("complementary", { name: "Coaching" });
	}

	async goto(query = "") {
		await this.page.goto(`/typing/practice${query ? `?${query}` : ""}`);
		await this.ready();
	}

	/** Text loaded and the input ready for keys. */
	async ready() {
		await expect(this.words.first()).not.toBeEmpty();
		await expect(this.input).toBeEnabled();
	}

	/** The text on screen, words separated by single spaces. */
	async text() {
		const words = await this.words.allTextContents();
		return words.join("").replace(/ /g, " ");
	}

	/** The words on screen (spacers dropped). */
	async wordList() {
		return (await this.words.allTextContents())
			.map((w) => w.replace(/\s/g, ""))
			.filter(Boolean);
	}

	async type(text: string, delay = 0) {
		await this.input.focus();
		await this.page.keyboard.type(text, { delay });
	}

	/** One code point at a time, as IMEs and non-Latin keyboards send them. */
	async insert(text: string) {
		await this.input.focus();
		for (const ch of Array.from(text)) await this.page.keyboard.insertText(ch);
	}

	/** Types the whole text, finishing the test. */
	async finish() {
		await this.type(await this.text());
		await expect(this.results).toBeVisible();
	}

	async pickLength(name: string | RegExp) {
		await this.length.click();
		await this.page.getByRole("menuitemradio", { name }).click();
	}

	async customLength() {
		await this.length.click();
		await this.page.getByRole("menuitem", { name: "Custom length…" }).click();
		return this.page.getByRole("dialog");
	}

	async pickLanguage(name: RegExp, search?: string) {
		await this.language.click();
		if (search)
			await this.page.getByPlaceholder("Search languages…").fill(search);
		await this.page.getByRole("option", { name }).click();
	}

	mode(name: string | RegExp) {
		return this.modes.getByRole("button", { name });
	}

	/** A card in the side rails (not the test itself). */
	card(title: string) {
		return this.page
			.getByRole("complementary")
			.getByRole("region", { name: title, exact: true });
	}

	/** Letters in word `index` with the given status. */
	letters(index: number, status: "correct" | "incorrect" | "pending") {
		return this.page.locator(`[data-word='${index}'] [data-status=${status}]`);
	}
}

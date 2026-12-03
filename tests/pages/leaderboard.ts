import type { Page } from "@playwright/test";

export class LeaderboardPage {
	readonly heading;
	readonly table;
	readonly rows;
	readonly podium;
	readonly test;
	readonly standing;
	readonly language;

	constructor(readonly page: Page) {
		this.heading = page.getByRole("heading", { level: 1, name: "Leaderboard" });
		this.table = page.getByRole("table", { name: "Leaderboard" });
		this.rows = this.table.locator("tbody tr");
		this.podium = page.getByRole("list", { name: "Top three" });
		this.test = page.getByRole("region", { name: "Test" });
		this.standing = page.getByRole("region", { name: "Your standing" });
		this.language = this.test.getByRole("button", { name: "Language" });
	}

	async goto() {
		await this.page.goto("/leaderboard");
	}

	row(name: string) {
		return this.rows.filter({ hasText: name });
	}

	stat(label: string) {
		return this.page.getByRole("term").filter({ hasText: label }).locator("..");
	}
}

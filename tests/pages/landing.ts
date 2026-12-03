import type { Page } from "@playwright/test";

export class LandingPage {
	readonly heading;
	readonly live;
	readonly winners;
	readonly practiceLink;
	readonly raceLink;
	readonly signIn;
	readonly videoToggle;

	constructor(readonly page: Page) {
		this.heading = page.getByRole("heading", { level: 1, name: "Keys" });
		this.live = page.getByRole("region", { name: "Live on Keys" });
		this.winners = page.getByRole("region", { name: "Latest winners" });
		this.practiceLink = page.getByRole("link", { name: "Hit the keys" });
		this.raceLink = page.getByRole("link", { name: "Race friends" });
		this.signIn = page
			.getByRole("navigation")
			.getByRole("link", { name: "Sign in" });
		this.videoToggle = page.getByRole("button", { name: /background video/ });
	}

	async goto() {
		await this.page.goto("/");
	}

	tile(label: string) {
		return this.live.getByRole("group", { name: label });
	}
}

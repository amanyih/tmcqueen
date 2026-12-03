import type { Page } from "@playwright/test";

/** What every app page has: the navbar, account menu, banners and footer. */
export class Shell {
	readonly header;
	readonly mainNav;
	readonly footer;
	readonly signIn;
	readonly accountMenu;
	readonly notifications;
	readonly dailyStreak;
	readonly themeToggle;
	readonly mobileMenu;

	constructor(readonly page: Page) {
		this.header = page.getByRole("banner");
		this.mainNav = page.getByRole("navigation", { name: "Main" });
		this.footer = page.getByRole("contentinfo");
		this.signIn = this.header.getByRole("link", { name: "Sign in" });
		this.accountMenu = page.getByRole("button", { name: /^Account menu/ });
		this.notifications = page.getByRole("button", { name: /^Notifications/ });
		this.dailyStreak = page.getByRole("link", { name: /^Daily challenge/ });
		this.themeToggle = page.getByRole("button", { name: "Toggle theme" });
		this.mobileMenu = page.getByRole("button", { name: "Open menu" });
	}

	async openAccountMenu() {
		await this.accountMenu.click();
		return this.page.getByRole("menu");
	}

	async signOut() {
		const menu = await this.openAccountMenu();
		await menu.getByRole("menuitem", { name: "Sign out" }).click();
	}

	async pickTheme(name: "Light" | "Dark" | "System") {
		await this.themeToggle.click();
		await this.page.getByRole("menuitem", { name }).click();
	}

	feedbackDialog() {
		return this.page.getByRole("dialog", {
			name: "Report a bug or share an idea",
		});
	}

	toast(text: string | RegExp) {
		return this.page.locator("[data-sonner-toast]").filter({ hasText: text });
	}
}

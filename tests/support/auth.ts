import type { BrowserContext, Page, Route } from "@playwright/test";
import { type AccountKind, authSession } from "../fixtures/account";

type Session = ReturnType<typeof authSession>;
type AuthRequest = { path: string; body: Record<string, unknown> | null };
type Reply = { status?: number; body: unknown };
type AuthHandler = (request: AuthRequest) => Reply | Promise<Reply>;

const COOKIE = "better-auth.session_token";

/** A Better Auth error reply. */
export const authError = (
	status: number,
	message: string,
	code = message.toUpperCase().replace(/\W+/g, "_"),
): Reply => ({ status, body: { code, message } });

/**
 * Stands in for Better Auth (/api/auth/*) on the site itself. The session is
 * state: signing in or out changes what get-session returns next, and the
 * session cookie the route guard (proxy.ts) checks is kept in step.
 */
export class Auth {
	session: Session | null = null;
	/** Who is signed in right now ("visitor" when nobody). */
	kind: AccountKind = "visitor";
	/** Called whenever who is signed in changes. */
	onChange: (kind: AccountKind) => void = () => {};
	readonly requests: AuthRequest[] = [];
	readonly unhandled: string[] = [];
	private handlers = new Map<string, AuthHandler>();
	private context: BrowserContext | null = null;
	private baseURL = "";

	/** Accounts that can sign in with email and password. */
	readonly passwords = new Map<
		string,
		{
			password: string;
			kind: Exclude<AccountKind, "visitor">;
			twoFactor?: boolean;
		}
	>();

	async install(page: Page, baseURL: string) {
		this.context = page.context();
		this.baseURL = baseURL;
		// Signed in before the page existed: set the cookie now.
		if (this.session) await this.setCookie();
		this.defaults();
		await page.route(`${baseURL}/api/auth/**`, (route) => this.handle(route));
	}

	/** Answer an auth endpoint, e.g. "sign-in/email". */
	on(path: string, handler: AuthHandler | Reply) {
		this.handlers.set(
			path,
			typeof handler === "function" ? handler : () => handler,
		);
		return this;
	}

	/** Like `on`, but leaves an answer a test already set. */
	private fallback(path: string, handler: AuthHandler | Reply) {
		if (!this.handlers.has(path)) this.on(path, handler);
		return this;
	}

	/** Requests sent to `path`. */
	calls(path: string) {
		return this.requests.filter((r) => r.path === path);
	}

	/** Start a session as `kind` ("visitor": end it). */
	async signIn(kind: AccountKind) {
		if (kind === "visitor") return this.signOut();
		this.session = authSession(kind);
		this.kind = kind;
		this.onChange(kind);
		await this.setCookie();
	}

	private async setCookie() {
		if (!this.context || !this.session) return;
		await this.context.addCookies([
			{ name: COOKIE, value: this.session.session.token, url: this.baseURL },
		]);
	}

	async signOut() {
		this.session = null;
		this.kind = "visitor";
		this.onChange("visitor");
		await this.context?.clearCookies({ name: COOKIE });
	}

	private defaults() {
		const error = (status: number, code: string, message: string) =>
			authError(status, message, code);
		this.fallback("get-session", () => ({ body: this.session }));
		this.fallback("token", () =>
			this.session
				? { body: { token: "test-hudson-jwt" } }
				: error(401, "UNAUTHORIZED", "Unauthorized"),
		);
		this.fallback("sign-out", async () => {
			await this.signOut();
			return { body: { success: true } };
		});
		this.fallback("sign-in/email", async ({ body }) => {
			const account = this.passwords.get(String(body?.email));
			if (!account || account.password !== body?.password) {
				return error(
					401,
					"INVALID_EMAIL_OR_PASSWORD",
					"Invalid email or password",
				);
			}
			if (account.twoFactor) return { body: { twoFactorRedirect: true } };
			await this.signIn(account.kind);
			return {
				body: {
					redirect: false,
					token: this.session?.session.token,
					user: this.session?.user,
				},
			};
		});
		this.fallback("sign-up/email", async () => {
			await this.signIn("newcomer");
			return {
				body: { token: this.session?.session.token, user: this.session?.user },
			};
		});
		this.fallback("sign-in/anonymous", async () => {
			await this.signIn("guest");
			return {
				body: { token: this.session?.session.token, user: this.session?.user },
			};
		});
		this.fallback("request-password-reset", { body: { status: true } });
		this.fallback("reset-password", { body: { status: true } });
		this.fallback("send-verification-email", { body: { status: true } });
		this.fallback("list-accounts", () => ({
			body: this.session
				? [
						{
							id: "acc-1",
							providerId: "credential",
							accountId: this.session.user.id,
							scopes: [],
						},
					]
				: [],
		}));
	}

	private async handle(route: Route) {
		const request = route.request();
		const url = new URL(request.url());
		const path = url.pathname.replace(/^\/api\/auth\//, "");
		let body: Record<string, unknown> | null = null;
		try {
			body = request.postDataJSON();
		} catch {
			body = null;
		}
		const recorded = { path, body };
		this.requests.push(recorded);
		const handler = this.handlers.get(path);
		if (!handler) {
			this.unhandled.push(`${request.method()} /api/auth/${path}`);
			return route.fulfill({
				status: 501,
				json: { message: `Not mocked: ${path}` },
			});
		}
		const reply = await handler(recorded);
		await route
			.fulfill({ status: reply.status ?? 200, json: reply.body })
			.catch(() => undefined);
	}
}

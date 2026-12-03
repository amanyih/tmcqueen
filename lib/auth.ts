import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError } from "better-auth/api";
import { anonymous, jwt, twoFactor } from "better-auth/plugins";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { user } from "@/lib/db/schema";
import { resetPasswordEmail, verifyEmail } from "@/lib/email-template";
import { logger } from "@/lib/logger";
import { sendMail } from "@/lib/mailer";
import { serverErrors } from "@/lib/telemetry/errors";

export type SocialProvider = "google" | "github";
const SOCIAL_PROVIDERS = new Set<string>(["google", "github"]);

function providerConfig(id?: string, secret?: string) {
	return id && secret ? { clientId: id, clientSecret: secret } : undefined;
}

const github = providerConfig(
	process.env.GITHUB_CLIENT_ID,
	process.env.GITHUB_CLIENT_SECRET,
);
const google = providerConfig(
	process.env.GOOGLE_CLIENT_ID,
	process.env.GOOGLE_CLIENT_SECRET,
);

/** Social providers with credentials configured; the UI only offers these. */
export const enabledSocialProviders: SocialProvider[] = [
	...(google ? (["google"] as const) : []),
	...(github ? (["github"] as const) : []),
];

/**
 * Ask Hudson to move a guest's races onto the account that replaced it. The
 * claim is signed here (only this server can), naming both identities.
 */
async function claimGuestRaces(
	guestId: string,
	user: { id: string; email: string; name: string; emailVerified: boolean },
) {
	try {
		const { token } = await auth.api.signJWT({
			body: {
				payload: {
					sub: user.id,
					email: user.email,
					name: user.name,
					emailVerified: user.emailVerified,
					purpose: "claim-guest",
					claimGuest: guestId,
					exp: Math.floor(Date.now() / 1000) + 120,
				},
			},
		});
		const backend =
			process.env.HUDSON_INTERNAL_URL ??
			process.env.NEXT_PUBLIC_BACKEND_URL ??
			"http://localhost:5000/api";
		const res = await fetch(`${backend}/user/claim-guest`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ token }),
		});
		if (!res.ok) logger.warn({ status: res.status }, "guest claim failed");
	} catch (error) {
		// Never block sign-up over this.
		logger.warn({ err: error }, "guest claim failed");
	}
}

/**
 * Delete the user's Hudson data first (results, races, stats…). If that
 * fails, the account isn't deleted either, so nothing is left orphaned.
 */
async function deleteHudsonData(user: {
	id: string;
	email: string;
	name: string;
	emailVerified: boolean;
}) {
	const { token } = await auth.api.signJWT({
		body: {
			payload: {
				sub: user.id,
				email: user.email,
				name: user.name,
				emailVerified: user.emailVerified,
				exp: Math.floor(Date.now() / 1000) + 120,
			},
		},
	});
	const backend =
		process.env.HUDSON_INTERNAL_URL ??
		process.env.NEXT_PUBLIC_BACKEND_URL ??
		"http://localhost:5000/api";
	const res = await fetch(`${backend}/user/me`, {
		method: "DELETE",
		headers: { Authorization: `Bearer ${token}` },
	}).catch(() => null);
	// 404: Hudson never knew this user (nothing to delete).
	if (!res || (!res.ok && res.status !== 404)) {
		throw new APIError("INTERNAL_SERVER_ERROR", {
			message: "Could not delete your data. Nothing was deleted; try again.",
		});
	}
}

/** Better Auth's own messages, into the site's logs. */
export const authLogger = {
	level: "warn" as const,
	log(
		level: "info" | "warn" | "error" | "debug",
		message: string,
		...args: unknown[]
	) {
		const err = args.find((arg) => arg instanceof Error);
		logger[level](err ? { err } : {}, `auth: ${message}`);
	},
};

/**
 * Better Auth's failures: answers to the visitor (4xx) are normal, anything
 * else is ours to fix.
 */
export function reportAuthError(error: unknown) {
	if (error instanceof APIError && error.statusCode < 500) return;
	logger.error({ err: error }, "auth request failed");
	serverErrors.capture(error, { source: "auth" });
}

export const auth = betterAuth({
	baseURL: process.env.BETTER_AUTH_URL,
	logger: authLogger,
	onAPIError: { onError: reportAuthError },
	// On by default in production; AUTH_RATE_LIMIT=off only for test stacks
	// that create many accounts from one IP.
	rateLimit: {
		enabled:
			process.env.AUTH_RATE_LIMIT !== "off" &&
			process.env.NODE_ENV === "production",
	},
	database: drizzleAdapter(db, {
		provider: "pg",
	}),
	databaseHooks: {
		account: {
			create: {
				// Google and GitHub vouch for the address: signing up (or linking)
				// with them always counts as a verified email.
				after: async (account) => {
					if (!SOCIAL_PROVIDERS.has(account.providerId)) return;
					await db
						.update(user)
						.set({ emailVerified: true })
						.where(eq(user.id, account.userId));
				},
			},
		},
	},
	user: {
		deleteUser: {
			enabled: true,
			beforeDelete: async (user) => {
				await deleteHudsonData(user);
			},
		},
	},
	emailAndPassword: {
		enabled: true,
		resetPasswordTokenExpiresIn: 60 * 60,
		sendResetPassword: async ({ user, url }) => {
			await sendMail({ to: user.email, ...resetPasswordEmail(user, url) });
		},
	},
	emailVerification: {
		sendOnSignUp: true,
		autoSignInAfterVerification: true,
		expiresIn: 60 * 60 * 24,
		sendVerificationEmail: async ({ user, url }) => {
			await sendMail({ to: user.email, ...verifyEmail(user, url) });
		},
	},
	socialProviders: {
		...(github ? { github } : {}),
		...(google ? { google } : {}),
	},
	plugins: [
		// Authenticator-app (TOTP) sign-in codes, with one-time backup codes.
		// Turning it on needs a first valid code, so a mis-scan can't lock
		// anyone out.
		twoFactor({ issuer: "Keys" }),
		// Guests race from a link without an account; signing up later
		// replaces the guest session with a real one.
		anonymous({
			emailDomainName: "guest.keys.local",
			generateName: () => `Guest ${Math.floor(1000 + Math.random() * 9000)}`,
			// A guest who signs up or signs in keeps their races.
			onLinkAccount: async ({ anonymousUser, newUser }) => {
				await claimGuestRaces(anonymousUser.user.id, newUser.user);
			},
		}),
		jwt({
			jwt: {
				issuer: process.env.BETTER_AUTH_JWT_ISSUER,
				audience: process.env.BETTER_AUTH_JWT_AUDIENCE || "hudson",
				expirationTime: "5m",
				definePayload: ({ user }) => ({
					email: user.email,
					name: user.name,
					image: user.image,
					emailVerified: user.emailVerified,
					twoFactorEnabled: Boolean(
						(user as { twoFactorEnabled?: boolean | null }).twoFactorEnabled,
					),
					isAnonymous: Boolean(
						(user as { isAnonymous?: boolean | null }).isAnonymous,
					),
				}),
			},
		}),
	],
});

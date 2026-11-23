import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { anonymous, jwt } from "better-auth/plugins";
import { db } from "@/lib/db";
import { linkEmail, sendMail } from "@/lib/mailer";

export type SocialProvider = "google" | "github";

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

export const auth = betterAuth({
	baseURL: process.env.BETTER_AUTH_URL,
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
	emailAndPassword: {
		enabled: true,
		resetPasswordTokenExpiresIn: 60 * 60,
		sendResetPassword: async ({ user, url }) => {
			await sendMail({
				to: user.email,
				subject: "Reset your Keys password",
				...linkEmail("Reset your password:", url),
			});
		},
	},
	emailVerification: {
		sendOnSignUp: true,
		autoSignInAfterVerification: true,
		expiresIn: 60 * 60 * 24,
		sendVerificationEmail: async ({ user, url }) => {
			await sendMail({
				to: user.email,
				subject: "Verify your Keys email",
				...linkEmail("Confirm your email address:", url),
			});
		},
	},
	socialProviders: {
		...(github ? { github } : {}),
		...(google ? { google } : {}),
	},
	plugins: [
		// Guests race from a link without an account; signing up later
		// replaces the guest session with a real one.
		anonymous({
			emailDomainName: "guest.keys.local",
			generateName: () => `Guest ${Math.floor(1000 + Math.random() * 9000)}`,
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
					isAnonymous: Boolean(
						(user as { isAnonymous?: boolean | null }).isAnonymous,
					),
				}),
			},
		}),
	],
});

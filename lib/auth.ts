import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { jwt } from "better-auth/plugins";
import nodemailer from "nodemailer";
import { db } from "@/lib/db";

async function sendResetPassword({
	user,
	url,
}: {
	user: { email: string };
	url: string;
}) {
	if (!process.env.SMTP_HOST) {
		console.info(`Password reset link for ${user.email}: ${url}`);
		return;
	}

	const transport = nodemailer.createTransport({
		host: process.env.SMTP_HOST,
		port: Number(process.env.SMTP_PORT || 587),
		secure: process.env.SMTP_SECURE === "true",
		auth:
			process.env.SMTP_USER && process.env.SMTP_PASSWORD
				? {
						user: process.env.SMTP_USER,
						pass: process.env.SMTP_PASSWORD,
					}
				: undefined,
	});

	await transport.sendMail({
		from: process.env.SMTP_FROM || "TMQueen <no-reply@tmqueen.local>",
		to: user.email,
		subject: "Reset your TMQueen password",
		text: `Reset your password: ${url}`,
		html: `<p>Reset your password:</p><p><a href="${url}">${url}</a></p>`,
	});
}

export const auth = betterAuth({
	baseURL: process.env.BETTER_AUTH_URL,
	database: drizzleAdapter(db, {
		provider: "pg",
	}),
	emailAndPassword: {
		enabled: true,
		sendResetPassword,
		resetPasswordTokenExpiresIn: 60 * 60,
	},
	socialProviders: {
		github: {
			clientId: process.env.GITHUB_CLIENT_ID || "",
			clientSecret: process.env.GITHUB_CLIENT_SECRET || "",
		},
		google: {
			clientId: process.env.GOOGLE_CLIENT_ID || "",
			clientSecret: process.env.GOOGLE_CLIENT_SECRET || "",
		},
	},
	plugins: [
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
				}),
			},
		}),
	],
});

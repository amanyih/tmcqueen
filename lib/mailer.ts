import nodemailer from "nodemailer";
import { logger } from "@/lib/logger";

type Mail = {
	to: string;
	subject: string;
	text: string;
	html: string;
};

let transport: ReturnType<typeof nodemailer.createTransport> | null = null;

function getTransport() {
	if (!transport) {
		transport = nodemailer.createTransport({
			host: process.env.SMTP_HOST,
			port: Number(process.env.SMTP_PORT || 587),
			secure: process.env.SMTP_SECURE === "true",
			auth:
				process.env.SMTP_USER && process.env.SMTP_PASSWORD
					? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD }
					: undefined,
		});
	}
	return transport;
}

/**
 * Sends an email through SMTP. Without SMTP_HOST (local dev without Mailpit)
 * the message is logged instead so links are still reachable.
 */
export async function sendMail(mail: Mail) {
	if (!process.env.SMTP_HOST) {
		logger.info(
			{ subject: mail.subject },
			`mail not sent (no SMTP_HOST)\n${mail.text}`,
		);
		return;
	}

	await getTransport().sendMail({
		from: process.env.SMTP_FROM || "Keys <no-reply@keys.local>",
		...mail,
	});
}

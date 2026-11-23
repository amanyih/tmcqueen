import nodemailer from "nodemailer";

type Mail = {
	to: string;
	subject: string;
	text: string;
	html: string;
};

let transport: nodemailer.Transporter | null = null;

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
		console.info(
			`[mail] to=${mail.to} subject="${mail.subject}"\n${mail.text}`,
		);
		return;
	}

	await getTransport().sendMail({
		from: process.env.SMTP_FROM || "TMQueen <no-reply@tmqueen.local>",
		...mail,
	});
}

export function linkEmail(intro: string, url: string) {
	return {
		text: `${intro}\n\n${url}`,
		html: `<p>${intro}</p><p><a href="${url}">${url}</a></p>`,
	};
}

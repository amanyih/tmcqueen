import { siteUrl } from "@/lib/urls";

/**
 * Keys' transactional email: logo, a heading, a short message, one button,
 * a fallback link and a quiet footer. Table layout with inline styles so it
 * renders the same in Gmail, Outlook and Apple Mail; a plain-text twin for
 * clients that don't show HTML.
 */
export type EmailContent = {
	/** Inbox preview line (hidden in the body). */
	preheader: string;
	heading: string;
	/** Paragraphs of plain text (escaped). */
	paragraphs: string[];
	button: { label: string; url: string };
	/** Small print under the button, e.g. when the link expires. */
	note?: string;
	/** Why they got this email. */
	reason: string;
};

const ink = "#1a1616";
const muted = "#6f6767";
const line = "#e9e5e4";
const paper = "#f6f4f4";
const accent = "#c1281b";
const font =
	"-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";

export function escapeHtml(value: string) {
	return value
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#39;");
}

export function brandedEmail(content: EmailContent) {
	const site = siteUrl();
	const e = escapeHtml;
	const url = e(content.button.url);
	const paragraphs = content.paragraphs
		.map(
			(p) =>
				`<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:${ink};">${e(p)}</p>`,
		)
		.join("");

	const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light">
<title>${e(content.heading)}</title>
</head>
<body style="margin:0;padding:0;background:${paper};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${e(content.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${paper};">
<tr><td align="center" style="padding:32px 16px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">
    <tr><td style="padding:0 4px 20px;">
      <a href="${e(site)}" style="text-decoration:none;color:${ink};font-family:${font};">
        <img src="${e(site)}/icons/icon-192.png" width="32" height="32" alt="" style="vertical-align:middle;border:0;">
        <span style="vertical-align:middle;margin-left:8px;font-size:20px;font-weight:700;letter-spacing:-0.5px;color:${ink};">keys</span>
      </a>
    </td></tr>
    <tr><td style="background:#ffffff;border:1px solid ${line};border-radius:16px;padding:36px 32px;font-family:${font};">
      <h1 style="margin:0 0 16px;font-size:24px;line-height:1.3;font-weight:700;letter-spacing:-0.5px;color:${ink};">${e(content.heading)}</h1>
      ${paragraphs}
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0;">
        <tr><td style="border-radius:10px;background:${accent};">
          <a href="${url}" style="display:inline-block;padding:13px 26px;font-family:${font};font-size:16px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:10px;">${e(content.button.label)}</a>
        </td></tr>
      </table>
      ${content.note ? `<p style="margin:0 0 16px;font-size:14px;line-height:1.6;color:${muted};">${e(content.note)}</p>` : ""}
      <p style="margin:24px 0 0;padding-top:20px;border-top:1px solid ${line};font-size:13px;line-height:1.6;color:${muted};">
        Button not working? Paste this link into your browser:<br>
        <a href="${url}" style="color:${accent};word-break:break-all;">${url}</a>
      </p>
    </td></tr>
    <tr><td style="padding:20px 4px 0;font-family:${font};font-size:12px;line-height:1.6;color:${muted};">
      ${e(content.reason)}<br>
      <a href="${e(site)}" style="color:${muted};">Keys</a> ·
      <a href="${e(site)}/privacy" style="color:${muted};">Privacy</a> ·
      <a href="${e(site)}/terms" style="color:${muted};">Terms</a>
    </td></tr>
  </table>
</td></tr>
</table>
</body>
</html>`;

	const text = [
		content.heading,
		"",
		...content.paragraphs.flatMap((p) => [p, ""]),
		`${content.button.label}: ${content.button.url}`,
		"",
		...(content.note ? [content.note, ""] : []),
		"—",
		content.reason,
		`Keys · ${site}`,
	].join("\n");

	return { html, text };
}

/** "Hi Mia," or just "Hi," for a name that's really an email or empty. */
const greeting = (name?: string | null) =>
	name && !name.includes("@") ? `Hi ${name},` : "Hi,";

export function verifyEmail(user: { name?: string | null }, url: string) {
	return {
		subject: "Confirm your email for Keys",
		...brandedEmail({
			preheader: "One click and your results can be ranked.",
			heading: "Confirm your email",
			paragraphs: [
				greeting(user.name),
				"Thanks for joining Keys. Confirm this address so your results can appear on the leaderboard and the daily challenge board.",
			],
			button: { label: "Confirm email", url },
			note: "This link works for 24 hours.",
			reason:
				"You got this email because this address was used to sign up for Keys. If that wasn't you, you can ignore it.",
		}),
	};
}

export function resetPasswordEmail(
	user: { name?: string | null; email: string },
	url: string,
) {
	return {
		subject: "Reset your Keys password",
		...brandedEmail({
			preheader: "Choose a new password for your Keys account.",
			heading: "Reset your password",
			paragraphs: [
				greeting(user.name),
				`We got a request to reset the password for ${user.email}. Choose a new one with the button below.`,
			],
			button: { label: "Choose a new password", url },
			note: "This link works for 1 hour. If you didn't ask for this, ignore this email; your password won't change.",
			reason:
				"You got this email because a password reset was requested for your Keys account.",
		}),
	};
}

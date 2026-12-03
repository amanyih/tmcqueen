import { afterEach, describe, expect, it, vi } from "vitest";
import { logger } from "./logger";
import { sendMail } from "./mailer";

describe("sendMail without SMTP_HOST", () => {
	afterEach(() => {
		vi.unstubAllEnvs();
		vi.restoreAllMocks();
	});

	it("logs the message so its links can be followed, without the recipient", async () => {
		vi.stubEnv("SMTP_HOST", "");
		const info = vi.spyOn(logger, "info").mockImplementation(() => {});
		const to = ["ada", "example.com"].join("@");
		await sendMail({
			to,
			subject: "Verify your email",
			text: "Open http://localhost:3000/verify?token=t",
			html: "<p>…</p>",
		});
		expect(info).toHaveBeenCalledWith(
			{ subject: "Verify your email" },
			"mail not sent (no SMTP_HOST)\nOpen http://localhost:3000/verify?token=t",
		);
		expect(JSON.stringify(info.mock.calls)).not.toContain(to);
	});
});

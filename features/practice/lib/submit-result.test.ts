import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/types/api-error";
import { saveResult, submitResult } from "./submit-result";

const post = vi.hoisted(() => vi.fn());
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock("@/lib/api-client", () => ({ post }));
vi.mock("sonner", () => ({ toast }));

beforeEach(() => {
	post.mockReset();
	toast.success.mockReset();
	toast.error.mockReset();
});

const payload = { wpm: 92, accuracy: 97 };

describe("saving a result", () => {
	it("posts the result and returns its id", async () => {
		post.mockResolvedValue({ id: "r1" });
		await expect(saveResult(payload)).resolves.toEqual({
			status: "saved",
			id: "r1",
		});
		expect(post).toHaveBeenCalledWith("/result", payload);
		expect(toast.success).not.toHaveBeenCalled();
	});

	it("announces each badge it unlocked", async () => {
		post.mockResolvedValue({
			id: "r1",
			newBadges: [
				{ name: "Cruising", xp: 50 },
				{ name: "Overtaker", xp: 150 },
			],
		});
		await saveResult(payload);
		expect(toast.success.mock.calls).toEqual([
			["Badge unlocked: Cruising", { description: "+50 XP" }],
			["Badge unlocked: Overtaker", { description: "+150 XP" }],
		]);
	});

	it("a result whose numbers don't add up is rejected, not retried", async () => {
		post.mockRejectedValue(new ApiError("Bad result", 400));
		await expect(saveResult(payload)).resolves.toEqual({ status: "rejected" });
		expect(toast.error).toHaveBeenCalledWith("This result wasn't saved", {
			description: expect.stringMatching(/didn't add up/),
		});
	});

	it("rate limits ask to wait", async () => {
		post.mockRejectedValue(new ApiError("Too many", 429));
		await expect(submitResult(payload)).resolves.toBe("failed");
		expect(toast.error).toHaveBeenCalledWith("Could not save your result", {
			description: expect.stringMatching(/Wait a moment/),
		});
	});

	it("other failures suggest checking the connection", async () => {
		post.mockRejectedValue(new Error("Network Error"));
		await expect(submitResult(payload)).resolves.toBe("failed");
		expect(toast.error).toHaveBeenCalledWith("Could not save your result", {
			description: "Check your connection and try again.",
		});
	});

	it("stays quiet when asked (background retries)", async () => {
		post.mockRejectedValueOnce(new ApiError("Bad", 400));
		post.mockRejectedValueOnce(new ApiError("Down", 503));
		await expect(submitResult(payload, { quiet: true })).resolves.toBe(
			"rejected",
		);
		await expect(submitResult(payload, { quiet: true })).resolves.toBe(
			"failed",
		);
		expect(toast.error).not.toHaveBeenCalled();
	});
});

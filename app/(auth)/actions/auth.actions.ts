"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ApiError } from "@/types/api-error";
import type { LoginDto, SignupDto } from "@/types/dtos";
import type { User } from "@/types/types";
import { get, post } from "../../../lib/api-client";
import { AuthSchema } from "../schemas/auth.schema";

const AUTH_ERROR = "An unexpected error occurred, please try again";

export async function login(_prevState: unknown, formData: FormData) {
	const result = AuthSchema.safeParse(Object.fromEntries(formData));

	if (!result.success) {
		return {
			errors: result.error.flatten().fieldErrors,
		};
	}

	try {
		// biome-ignore lint/suspicious/noExplicitAny: Axios response type hard to strictly type here for headers
		const res = await post<LoginDto, any>("/auth/login", result.data, {}, true);
		const setCookieHeaders = res?.headers.get("set-cookie");
		if (!setCookieHeaders) {
			return {
				errors: {
					email: AUTH_ERROR,
					password: [],
				},
			};
		}

		const accessTokenMatch = setCookieHeaders.match(/access_token=([^;]+)/);
		if (!accessTokenMatch) {
			return {
				errors: {
					email: AUTH_ERROR,
					password: [],
				},
			};
		}

		const accessToken = accessTokenMatch[1];

		(await cookies()).set({ name: "access_token", value: accessToken });
	} catch (error: unknown) {
		if (error instanceof ApiError) {
			return {
				errors: {
					email: error.message,
					password: [],
				},
			};
		}

		return {
			errors: {
				email: AUTH_ERROR,
				password: [],
			},
		};
	}

	redirect("/typing/practice");
}

export async function signup(_prevState: unknown, formData: FormData) {
	const result = AuthSchema.safeParse(Object.fromEntries(formData));

	if (!result.success) {
		return {
			errors: result.error.flatten().fieldErrors,
			password: [],
		};
	}

	try {
		// biome-ignore lint/suspicious/noExplicitAny: Response type not used
		await post<SignupDto, any>("/auth/signup", result.data);
	} catch (error: unknown) {
		if (error instanceof ApiError) {
			return {
				errors: {
					email: error.message,
					password: [],
				},
			};
		}

		return {
			errors: {
				email: AUTH_ERROR,
				password: [],
			},
		};
	}
	redirect("/login");
}

export async function logout() {
	(await cookies()).delete("access_token");
	redirect("/");
}

export async function getUser() {
	try {
		await get<User>("/user/me");
	} catch {
		// ignore
	}
}

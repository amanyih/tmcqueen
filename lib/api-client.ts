import axios, { type AxiosRequestConfig, type AxiosResponse } from "axios";
import { ApiError } from "@/types/api-error";

type ApiEnvelope<T> = {
	success: boolean;
	statusCode: number;
	data: T;
};

let cachedToken: { value: string; expiresAt: number } | null = null;

const apiClient = axios.create({
	baseURL: process.env.NEXT_PUBLIC_BACKEND_URL,
	headers: {
		"Content-Type": "application/json",
	},
	withCredentials: true,
	timeout: 15_000,
});

export const REQUEST_ID_HEADER = "x-request-id";

/** A fresh id per call; hudson logs it and echoes it back. */
export function newRequestId() {
	if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
		return crypto.randomUUID();
	}
	// Plain-http origins other than localhost have no randomUUID.
	return Array.from({ length: 32 }, () =>
		Math.floor(Math.random() * 16).toString(16),
	).join("");
}

apiClient.interceptors.request.use(async (config) => {
	config.headers[REQUEST_ID_HEADER] ??= newRequestId();
	const token = await getHudsonToken();

	if (token) {
		config.headers.Authorization = `Bearer ${token}`;
	}

	return config;
});

// A cached token can be rejected (expired, keys rotated): drop it and retry
// the request once with a fresh one.
apiClient.interceptors.response.use(undefined, async (error) => {
	const config = error.config as
		| (AxiosRequestConfig & { _retried?: boolean })
		| undefined;
	if (
		axios.isAxiosError(error) &&
		error.response?.status === 401 &&
		config &&
		!config._retried &&
		cachedToken
	) {
		cachedToken = null;
		config._retried = true;
		return apiClient(config);
	}
	throw error;
});

/** Short-lived Better Auth JWT for hudson (cached ~4 minutes). */
export async function getHudsonToken() {
	if (typeof window === "undefined") {
		return null;
	}

	if (cachedToken && cachedToken.expiresAt > Date.now() + 10_000) {
		return cachedToken.value;
	}

	const response = await fetch("/api/auth/token", {
		credentials: "include",
	});

	if (!response.ok) {
		cachedToken = null;
		return null;
	}

	const data = (await response.json()) as { token?: string };

	if (!data.token) {
		return null;
	}

	cachedToken = {
		value: data.token,
		expiresAt: Date.now() + 4 * 60 * 1000,
	};

	return data.token;
}

async function post<T, R>(
	url: string,
	data: T,
	config: AxiosRequestConfig | undefined,
	returnRaw: true,
): Promise<AxiosResponse<ApiEnvelope<R>>>;
async function post<T, R>(
	url: string,
	data: T,
	config?: AxiosRequestConfig,
	returnRaw?: false,
): Promise<R>;
async function post<T, R>(
	url: string,
	data: T,
	config?: AxiosRequestConfig,
	returnRaw = false,
): Promise<R | AxiosResponse<ApiEnvelope<R>>> {
	try {
		const response: AxiosResponse<ApiEnvelope<R>> = await apiClient.post<
			ApiEnvelope<R>
		>(url, data, config);

		if (returnRaw) {
			return response;
		}

		return unwrap(response.data);
	} catch (error) {
		throw createApiError(error);
	}
}

async function get<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
	try {
		const response: AxiosResponse<ApiEnvelope<T>> = await apiClient.get<
			ApiEnvelope<T>
		>(url, config);

		return unwrap(response.data);
	} catch (error) {
		throw createApiError(error);
	}
}

async function put<T, R>(
	url: string,
	data: T,
	config?: AxiosRequestConfig,
): Promise<R> {
	try {
		const response: AxiosResponse<ApiEnvelope<R>> = await apiClient.put<
			ApiEnvelope<R>
		>(url, data, config);
		return unwrap(response.data);
	} catch (error) {
		throw createApiError(error);
	}
}

async function patch<T, R>(
	url: string,
	data: T,
	config?: AxiosRequestConfig,
): Promise<R> {
	try {
		const response: AxiosResponse<ApiEnvelope<R>> = await apiClient.patch<
			ApiEnvelope<R>
		>(url, data, config);
		return unwrap(response.data);
	} catch (error) {
		throw createApiError(error);
	}
}

async function del<T>(url: string, config?: AxiosRequestConfig): Promise<T> {
	try {
		const response: AxiosResponse<ApiEnvelope<T>> = await apiClient.delete<
			ApiEnvelope<T>
		>(url, config);
		return unwrap(response.data);
	} catch (error) {
		throw createApiError(error);
	}
}

function clearApiToken() {
	cachedToken = null;
}

function unwrap<T>(payload: ApiEnvelope<T> | T): T {
	if (
		payload &&
		typeof payload === "object" &&
		"success" in payload &&
		"data" in payload
	) {
		return (payload as ApiEnvelope<T>).data;
	}

	return payload as T;
}

function createApiError(error: unknown): ApiError {
	if (axios.isAxiosError(error)) {
		const data = error.response?.data;
		const statusCode = data?.statusCode ?? error.response?.status ?? 500;
		const message =
			data?.message ||
			error.response?.statusText ||
			error.message ||
			"An unexpected error occurred";
		const requestId =
			error.response?.headers?.[REQUEST_ID_HEADER] ??
			data?.requestId ??
			error.config?.headers?.[REQUEST_ID_HEADER];
		return new ApiError(
			message,
			statusCode,
			data,
			typeof requestId === "string" ? requestId : undefined,
		);
	} else {
		return new ApiError("An unexpected error occurred", 500);
	}
}

export { clearApiToken, get, patch, post, put, del };

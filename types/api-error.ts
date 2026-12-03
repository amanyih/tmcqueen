export class ApiError extends Error {
	public statusCode: number;
	// biome-ignore lint/suspicious/noExplicitAny: Data can be any shape
	public data: any;
	/** hudson's id for the request (x-request-id), to find it in the logs. */
	public requestId?: string;

	constructor(
		message: string,
		statusCode: number,
		// biome-ignore lint/suspicious/noExplicitAny: Data can be any shape
		data?: any,
		requestId?: string,
	) {
		super(message);
		this.name = "ApiError";
		this.statusCode = statusCode;
		this.data = data;
		this.requestId = requestId;
	}
}

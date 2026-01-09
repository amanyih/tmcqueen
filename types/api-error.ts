export class ApiError extends Error {
	public statusCode: number;
	// biome-ignore lint/suspicious/noExplicitAny: Data can be any shape
	public data: any;

	// biome-ignore lint/suspicious/noExplicitAny: Data can be any shape
	constructor(message: string, statusCode: number, data?: any) {
		super(message);
		this.name = "ApiError";
		this.statusCode = statusCode;
		this.data = data;
	}
}

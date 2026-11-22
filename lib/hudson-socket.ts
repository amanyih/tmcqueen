import { io, type Socket } from "socket.io-client";
import { getHudsonToken } from "@/lib/api-client";

/** Hudson's origin; socket namespaces are not under the /api prefix. */
function socketOrigin() {
	if (process.env.NEXT_PUBLIC_SOCKET_URL) {
		return process.env.NEXT_PUBLIC_SOCKET_URL;
	}
	const backend =
		process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:5000/api";
	return new URL(backend, window.location.href).origin;
}

/** Creates (but does not connect) an authenticated socket for a namespace. */
export function createHudsonSocket(
	namespace: "race" | "notifications",
): Socket {
	return io(`${socketOrigin()}/${namespace}`, {
		transports: ["websocket"],
		autoConnect: false,
		// Called on every (re)connect, so expired tokens are refreshed.
		auth: (cb) => {
			void getHudsonToken().then((token) => cb({ token }));
		},
	});
}

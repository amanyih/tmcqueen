import type { Page, WebSocketRoute } from "@playwright/test";
import { HUDSON_URL } from "./hudson";

/**
 * A socket.io server in the test, on Playwright's WebSocket routing. It speaks
 * just enough of Engine.IO v4 / socket.io v5 for socket.io-client: the open
 * handshake, namespace connects, events, acknowledgements and pings.
 *
 *   const race = sockets.of("race");
 *   race.answer("race:join", ({ raceId }) => ({ ok: true, data: state }));
 *   race.emit("race:state", state);          // to every client in /race
 *   await race.received("race:finish");      // what the page sent
 */
export class SocketServer {
	private namespaces = new Map<string, Namespace>();
	private routes = new Set<WebSocketRoute>();
	/** Set to false to refuse connections (the page sees connect_error). */
	accepting = true;

	of(name: string) {
		let ns = this.namespaces.get(name);
		if (!ns) {
			ns = new Namespace(name);
			this.namespaces.set(name, ns);
		}
		return ns;
	}

	async install(page: Page) {
		const origin = new URL(HUDSON_URL).origin.replace(/^http/, "ws");
		await page.routeWebSocket(
			(url) => url.href.startsWith(`${origin}/socket.io/`),
			(ws) => this.connect(ws),
		);
	}

	/** Drop every connection (the client will try to reconnect). */
	disconnectAll() {
		for (const ws of this.routes) ws.close({ code: 1006, reason: "gone" });
		this.routes.clear();
	}

	private connect(ws: WebSocketRoute) {
		if (!this.accepting) {
			ws.close({ code: 1011, reason: "refused" });
			return;
		}
		this.routes.add(ws);
		const sid = Math.random().toString(36).slice(2);
		ws.send(
			`0${JSON.stringify({
				sid,
				upgrades: [],
				pingInterval: 20_000,
				pingTimeout: 600_000,
				maxPayload: 1_000_000,
			})}`,
		);
		const ping = setInterval(() => {
			try {
				ws.send("2");
			} catch {
				clearInterval(ping);
			}
		}, 20_000);
		ws.onClose(() => {
			clearInterval(ping);
			this.routes.delete(ws);
			for (const ns of this.namespaces.values()) ns.detach(ws);
		});
		ws.onMessage((raw) => {
			const text = typeof raw === "string" ? raw : raw.toString();
			if (text === "3") return; // pong
			if (!text.startsWith("4")) return;
			const packet = parsePacket(text.slice(1));
			const ns = this.of(packet.nsp);
			ns.receive(ws, packet);
		});
	}
}

type Packet = {
	type: number;
	nsp: string;
	id?: number;
	data?: unknown;
};

function parsePacket(text: string): Packet {
	let i = 0;
	const type = Number(text[i++]);
	let nsp = "/";
	if (text[i] === "/") {
		const end = text.indexOf(",", i);
		nsp = end === -1 ? text.slice(i) : text.slice(i, end);
		i = end === -1 ? text.length : end + 1;
	}
	let idText = "";
	while (i < text.length && /\d/.test(text[i])) idText += text[i++];
	const rest = text.slice(i);
	return {
		type,
		nsp: nsp.replace(/^\//, ""),
		id: idText ? Number(idText) : undefined,
		data: rest ? JSON.parse(rest) : undefined,
	};
}

// biome-ignore lint/suspicious/noExplicitAny: socket payloads are free-form
type Payload = any;
type Answer = (payload: Payload) => unknown | Promise<unknown>;

export class Namespace {
	private clients = new Set<WebSocketRoute>();
	private answers = new Map<string, Answer>();
	readonly events: { event: string; payload: Payload }[] = [];
	private waiters: {
		event: string;
		resolve: (payload: Payload) => void;
	}[] = [];
	private connectWaiters: (() => void)[] = [];
	/** The `auth` each client connected with (e.g. its token). */
	readonly auths: unknown[] = [];

	constructor(readonly name: string) {}

	get connected() {
		return this.clients.size;
	}

	/** Resolves once a client has joined this namespace. */
	waitForConnection() {
		if (this.clients.size) return Promise.resolve();
		return new Promise<void>((resolve) => this.connectWaiters.push(resolve));
	}

	/** Reply to `event` acks with what `answer` returns. */
	answer(event: string, answer: Answer | unknown) {
		this.answers.set(
			event,
			typeof answer === "function" ? (answer as Answer) : () => answer,
		);
		return this;
	}

	/** Send an event to every client in the namespace. */
	emit(event: string, ...args: unknown[]) {
		const frame = `42/${this.name},${JSON.stringify([event, ...args])}`;
		for (const ws of this.clients) ws.send(frame);
	}

	/** Payloads the page has sent for `event`. */
	sent(event: string) {
		return this.events.filter((e) => e.event === event).map((e) => e.payload);
	}

	/** The next `event` from the page (or one already sent if `past`). */
	received(event: string, { past = true } = {}): Promise<Payload> {
		if (past) {
			const seen = this.events.find((e) => e.event === event);
			if (seen) return Promise.resolve(seen.payload);
		}
		return new Promise((resolve) => this.waiters.push({ event, resolve }));
	}

	/** Close this namespace for every client (server-side disconnect). */
	kick() {
		for (const ws of this.clients) ws.send(`41/${this.name},`);
		this.clients.clear();
	}

	detach(ws: WebSocketRoute) {
		this.clients.delete(ws);
	}

	async receive(ws: WebSocketRoute, packet: Packet) {
		const prefix = `/${this.name},`;
		if (packet.type === 0) {
			this.auths.push(packet.data);
			this.clients.add(ws);
			ws.send(
				`40${prefix}${JSON.stringify({ sid: this.name + this.clients.size })}`,
			);
			for (const resolve of this.connectWaiters.splice(0)) resolve();
			return;
		}
		if (packet.type === 1) {
			this.clients.delete(ws);
			return;
		}
		if (packet.type !== 2 || !Array.isArray(packet.data)) return;
		const [event, payload] = packet.data as [string, Payload];
		this.events.push({ event, payload });
		for (const w of this.waiters.filter((w) => w.event === event)) {
			this.waiters.splice(this.waiters.indexOf(w), 1);
			w.resolve(payload);
		}
		if (packet.id === undefined) return;
		const answer = this.answers.get(event);
		// No answer registered: leave the ack hanging, like a server that
		// never replies (the client's own timeout applies).
		if (!answer) return;
		const reply = await answer(payload);
		try {
			ws.send(`43${prefix}${packet.id}${JSON.stringify([reply])}`);
		} catch {
			// The page went away first.
		}
	}
}

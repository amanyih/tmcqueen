import type { RaceMessage, RaceState } from "@/features/race/types";
import {
	chatMessage,
	ME,
	participant,
	RACE_TEXT,
	REMATCH_ID,
	raceState,
} from "../fixtures/race";
import { fail, type Hudson } from "./hudson";
import type { Namespace, SocketServer } from "./socket-io";

/**
 * One race as hudson keeps it: REST (GET /race/:id, settings, rematch…) and
 * the socket room (watch, join, start, finish, chat) share this state, and
 * every change is pushed to the page as `race:state`, like the real server.
 * Tests move the race along with `countdown()`, `go()`, `progress()` and
 * `finishRace()`, and read what the page sent from `socket`.
 */
export class RaceRoom {
	state: RaceState;
	messages: RaceMessage[] = [];
	readonly socket: Namespace;

	constructor(
		private hudson: Hudson,
		sockets: SocketServer,
		state: Partial<RaceState> = {},
	) {
		this.state = raceState(state);
		this.socket = sockets.of("race");
		this.install();
	}

	get id() {
		return this.state.id;
	}

	get url() {
		return `/typing/race/${this.id}`;
	}

	/** Change the race and tell the page (as hudson does after any change). */
	update(patch: Partial<RaceState>) {
		this.state = {
			...this.state,
			...patch,
			serverTime: new Date().toISOString(),
		};
		this.socket.emit("race:state", this.state);
		return this.state;
	}

	/** Puts you (Ada) on the grid without going through the page. */
	seatMe() {
		return this.update({
			participants: [...this.state.participants, participant(ME)],
		});
	}

	/** 3 · 2 · 1: the race starts `ms` from now. */
	countdown(ms = 3000) {
		return this.update({
			status: "COUNTDOWN",
			text: this.state.text || RACE_TEXT,
			startTime: new Date(Date.now() + ms).toISOString(),
		});
	}

	/** Straight to racing (started a moment ago). */
	go(endsInMs = 120_000) {
		return this.update({
			status: "RUNNING",
			text: this.state.text || RACE_TEXT,
			startTime: new Date(Date.now() - 100).toISOString(),
			endsAt: new Date(Date.now() + endsInMs).toISOString(),
		});
	}

	/** Live positions from other racers (one batch, like the server's). */
	progress(...updates: { userId: string; position: number; wpm: number }[]) {
		this.socket.emit("race:progress-batch", { raceId: this.id, updates });
	}

	/** The race ends with these results. */
	finishRace(results: RaceState["results"]) {
		return this.update({
			status: "FINISHED",
			results,
			participants: this.state.participants.map((p) => {
				const r = results.find((x) => x.userId === p.id);
				return r ? { ...p, finished: true, place: r.rank, wpm: r.wpm } : p;
			}),
		});
	}

	/** Someone else says something in chat. */
	say(content: string, from = this.state.host) {
		const message = chatMessage(content, from, this.messages.length + 1);
		this.messages.push(message);
		this.socket.emit("race:message", message);
	}

	private install() {
		const mine = (id: string) => id === this.id;
		this.hudson
			.get("/race/:id", ({ params }) =>
				mine(params.id)
					? { ...this.state, serverTime: new Date().toISOString() }
					: fail(404, "Race not found"),
			)
			.get("/race/:id/messages", () => this.messages)
			.get("/user/invite-search", { friends: [], exact: null })
			.patch("/race/:id", ({ body }) => this.update(body))
			.patch("/race/:id/name", ({ body }) =>
				this.update({
					participants: this.state.participants.map((p) =>
						p.id === ME.id
							? { ...p, displayName: body.name, profileName: p.displayName }
							: p,
					),
				}),
			)
			.delete("/race/:id", () => this.update({ status: "CANCELLED" }))
			.post("/race/:id/rematch", () => {
				this.update({ rematchId: REMATCH_ID });
				return raceState({
					id: REMATCH_ID,
					host: ME,
					participants: [participant(ME)],
				});
			})
			.post("/race/:id/invite", ({ body }) =>
				this.update({
					invitedUsers: [...this.state.invitedUsers, ...(body.userIds ?? [])],
				}),
			);

		const ok = (data: unknown) => ({ ok: true, data });
		this.socket
			.answer("race:watch", ({ raceId }: { raceId: string }) =>
				mine(raceId)
					? ok({ ...this.state, serverTime: new Date().toISOString() })
					: { ok: false, error: "Race not found" },
			)
			.answer("race:join", () => ok(this.seatMe()))
			.answer("race:leave", () => {
				this.update({
					participants: this.state.participants.filter((p) => p.id !== ME.id),
				});
				return ok(true);
			})
			.answer("race:start", () => ok(this.countdown()))
			.answer("race:finish", () =>
				ok(
					this.update({
						participants: this.state.participants.map((p) =>
							p.id === ME.id ? { ...p, finished: true, place: 1 } : p,
						),
					}),
				),
			)
			.answer("race:message", ({ content }: { content: string }) => {
				const message = chatMessage(content, ME, this.messages.length + 1);
				this.messages.push(message);
				this.socket.emit("race:message", message);
				return ok(message);
			});
	}
}

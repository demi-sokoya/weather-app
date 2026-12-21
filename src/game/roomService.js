import {
	ref,
	get,
	set,
	update,
	push,
	onValue,
	onDisconnect,
	runTransaction,
} from "firebase/database";
import { db } from "./firebase";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I
export const COUNTDOWN_MS = 4000;

const roomRef = (code, path = "") => ref(db, `rooms/${code}${path ? `/${path}` : ""}`);

const randomCode = (len = 5) =>
	Array.from({ length: len }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join("");

export const normalizeCode = (code) => code.trim().toUpperCase();

// Create a room, retrying on the unlikely chance a code is already taken.
export async function createRoom(uid, name) {
	for (let attempt = 0; attempt < 5; attempt++) {
		const code = randomCode();
		const result = await runTransaction(roomRef(code), (current) => {
			if (current !== null) return; // taken: abort
			return { status: "lobby", hostId: uid, players: { [uid]: { name } }, createdAt: Date.now() };
		});
		if (result.committed) return code;
	}
	throw new Error("Could not create a room, try again");
}

// Join only if the room exists, is in the lobby, and has no guest yet.
export async function joinRoom(rawCode, uid, name) {
	const code = normalizeCode(rawCode);
	const snap = await get(roomRef(code));
	if (!snap.exists()) throw new Error("No game with that code");

	const result = await runTransaction(roomRef(code), (room) => {
		if (room === null) return room; // not loaded yet, retried by Firebase
		if (room.hostId === uid) return room; // host rejoining
		if (room.guestId && room.guestId !== uid) return; // full
		if (room.status !== "lobby" && room.guestId !== uid) return; // already started
		room.guestId = uid;
		room.players = { ...room.players, [uid]: { name } };
		return room;
	});
	if (!result.committed) throw new Error("That game is full or already started");
	return code;
}

export function subscribeRoom(code, cb) {
	return onValue(roomRef(code), (snap) => cb(snap.val()));
}

// Offset between this client's clock and Firebase's, for a synced countdown.
export function subscribeClockOffset(cb) {
	return onValue(ref(db, ".info/serverTimeOffset"), (snap) => cb(snap.val() ?? 0));
}

// Mark this player online and clear the flag automatically on disconnect.
export function trackPresence(code, uid) {
	const presence = roomRef(code, `presence/${uid}`);
	const connected = ref(db, ".info/connected");
	return onValue(connected, (snap) => {
		if (snap.val() !== true) return;
		onDisconnect(presence).remove();
		set(presence, true);
	});
}

// Host: begin (or restart) a round. startAt is on the server's timeline.
export function startRound(code, challenge, serverNow) {
	return update(roomRef(code), {
		challenge,
		startAt: serverNow + COUNTDOWN_MS,
		status: "countdown",
		winner: null,
		guesses: null,
	});
}

export function addGuess(code, guess) {
	return push(roomRef(code, "guesses"), guess);
}

// Race-safe: only the first caller sets the winner; later callers get false.
export async function claimWin(code, winner) {
	const result = await runTransaction(roomRef(code, "winner"), (current) => {
		if (current !== null) return; // someone already won
		return winner;
	});
	if (result.committed) {
		await update(roomRef(code), { status: "finished" });
		return true;
	}
	return false;
}

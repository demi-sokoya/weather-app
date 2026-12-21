import { createContext, useContext, useEffect, useMemo, useState, useCallback } from "react";
import { firebaseConfigured, ensureUser } from "../game/firebase";
import {
	createRoom,
	joinRoom,
	subscribeRoom,
	subscribeClockOffset,
	trackPresence,
	startRound,
	addGuess,
	claimWin,
} from "../game/roomService";
import { geocodeCity, fetchCurrent } from "../utils/weatherApi";
import { pickChallenge, readValue, isMatch, hintFor } from "../utils/challenges";

const GameContext = createContext(null);

export const GameProvider = ({ children }) => {
	const [uid, setUid] = useState(null);
	const [name, setName] = useState("");
	const [code, setCode] = useState(null);
	const [room, setRoom] = useState(null);
	const [offset, setOffset] = useState(0);
	const [now, setNow] = useState(Date.now());
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState(null);

	// Subscribe to the room, the server clock and presence once we are in a room.
	useEffect(() => {
		if (!code || !uid) return;
		const unsubRoom = subscribeRoom(code, setRoom);
		const unsubOffset = subscribeClockOffset(setOffset);
		const unsubPresence = trackPresence(code, uid);
		return () => {
			unsubRoom();
			unsubOffset();
			unsubPresence();
		};
	}, [code, uid]);

	// Fast ticker only while a countdown is running.
	const startAt = room?.startAt;
	const status = room?.status;
	useEffect(() => {
		if (status !== "countdown") return;
		const id = setInterval(() => setNow(Date.now()), 100);
		return () => clearInterval(id);
	}, [status, startAt]);

	const serverNow = now + offset;
	const msToGo = startAt ? startAt - serverNow : null;

	// lobby | countdown | active | finished, with "active" derived from the clock.
	const phase = !room
		? null
		: status === "countdown"
			? msToGo > 0
				? "countdown"
				: "active"
			: status;

	const isHost = room?.hostId === uid;
	const opponentId = room ? (isHost ? room.guestId : room.hostId) : null;
	const opponentOnline = Boolean(opponentId && room?.presence?.[opponentId]);

	const guesses = useMemo(
		() =>
			Object.entries(room?.guesses ?? {})
				.map(([id, g]) => ({ id, ...g }))
				.sort((a, b) => a.ts - b.ts),
		[room?.guesses],
	);

	const run = useCallback(async (fn) => {
		setBusy(true);
		setError(null);
		try {
			return await fn();
		} catch (e) {
			setError(e.message);
			return null;
		} finally {
			setBusy(false);
		}
	}, []);

	const create = (playerName) =>
		run(async () => {
			const id = await ensureUser();
			setUid(id);
			setName(playerName);
			setCode(await createRoom(id, playerName));
		});

	const join = (rawCode, playerName) =>
		run(async () => {
			const id = await ensureUser();
			setUid(id);
			setName(playerName);
			setCode(await joinRoom(rawCode, id, playerName));
		});

	// Host only. Used for the first round and for "play again".
	const start = (difficulty = "normal") =>
		run(async () => {
			const challenge = await pickChallenge(difficulty);
			await startRound(code, challenge, Date.now() + offset);
		});

	const submitGuess = (text) =>
		run(async () => {
			if (phase !== "active") return;
			const place = await geocodeCity(text);
			if (!place) throw new Error(`Couldn't find "${text}"`);

			const duplicate = guesses.some(
				(g) => g.playerId === uid && g.lat === place.lat && g.lon === place.lon,
			);
			if (duplicate) throw new Error(`You already tried ${place.name}`);

			const weather = await fetchCurrent(place.lat, place.lon);
			const value = readValue(room.challenge, weather);
			const matched = isMatch(room.challenge, value);
			const { delta } = hintFor(room.challenge, value);
			const label = [place.name, place.state, place.country].filter(Boolean).join(", ");

			await addGuess(code, {
				playerId: uid,
				playerName: name,
				city: label,
				lat: place.lat,
				lon: place.lon,
				value,
				delta,
				matched,
				ts: Date.now() + offset,
			});
			if (matched) await claimWin(code, { playerId: uid, playerName: name, city: label, value });
		});

	const leave = () => {
		setCode(null);
		setRoom(null);
		setError(null);
	};

	return (
		<GameContext.Provider
			value={{
				firebaseConfigured,
				uid,
				code,
				room,
				phase,
				isHost,
				opponentOnline,
				msToGo,
				guesses,
				busy,
				error,
				create,
				join,
				start,
				submitGuess,
				leave,
			}}>
			{children}
		</GameContext.Provider>
	);
};

// eslint-disable-next-line react-refresh/only-export-components
export const useGame = () => {
	const ctx = useContext(GameContext);
	if (!ctx) throw new Error("useGame must be used inside GameProvider");
	return ctx;
};

import { useState } from "react";
import { Box, Button, Heading, HStack, Input, Text, VStack } from "@chakra-ui/react";
import { useGame } from "../../context/GameContext";

const panel = {
	backgroundColor: "var(--weather-input-bg)",
	color: "var(--weather-text-primary)",
	borderRadius: "1rem",
	padding: "1.5rem",
	width: "100%",
	maxWidth: "26rem",
};

// Create / join screen, and the waiting room once a code exists.
const Lobby = () => {
	const { code, room, isHost, busy, error, create, join, start, leave, firebaseConfigured } = useGame();
	const [name, setName] = useState("");
	const [joinCode, setJoinCode] = useState("");
	const [difficulty, setDifficulty] = useState("normal");

	if (!firebaseConfigured) {
		return (
			<Box style={panel}>
				<Text>
					Firebase isn't configured. Add the <code>VITE_FIREBASE_*</code> values to <code>.env</code> and restart the dev server.
				</Text>
			</Box>
		);
	}

	if (code && room) {
		const hasGuest = Boolean(room.guestId);
		return (
			<VStack style={panel} gap={4}>
				<Text color="var(--weather-text-secondary)">Join code</Text>
				<Heading size="4xl" letterSpacing="0.3em">{code}</Heading>
				<Text>{hasGuest ? "Both players are here." : "Waiting for player B to join..."}</Text>
				{isHost ? (
					<>
						<HStack>
							{["easy", "normal", "hard"].map((d) => (
								<Button
									key={d}
									size="sm"
									variant={difficulty === d ? "solid" : "outline"}
									onClick={() => setDifficulty(d)}>
									{d}
								</Button>
							))}
						</HStack>
						<Button disabled={!hasGuest || busy} loading={busy} onClick={() => start(difficulty)}>
							Start game
						</Button>
					</>
				) : (
					<Text color="var(--weather-text-secondary)">Waiting for the host to start...</Text>
				)}
				{error && <Text color="red.400">{error}</Text>}
				<Button variant="ghost" size="sm" onClick={leave}>Leave</Button>
			</VStack>
		);
	}

	const nameOk = name.trim().length > 0;
	return (
		<VStack style={panel} gap={4}>
			<Heading size="xl">Weather Race</Heading>
			<Text color="var(--weather-text-secondary)">First to find a city matching the target wins.</Text>
			<Input placeholder="Your name" value={name} maxLength={16} onChange={(e) => setName(e.target.value)} />
			<Button width="100%" disabled={!nameOk || busy} loading={busy} onClick={() => create(name.trim())}>
				Create game
			</Button>
			<Text color="var(--weather-text-secondary)">or</Text>
			<HStack width="100%">
				<Input
					placeholder="CODE"
					value={joinCode}
					maxLength={5}
					textTransform="uppercase"
					onChange={(e) => setJoinCode(e.target.value)}
				/>
				<Button disabled={!nameOk || joinCode.trim().length < 5 || busy} onClick={() => join(joinCode, name.trim())}>
					Join
				</Button>
			</HStack>
			{error && <Text color="red.400">{error}</Text>}
		</VStack>
	);
};

export default Lobby;

import { useState } from "react";
import { Box, Button, Heading, HStack, Input, Text, VStack } from "@chakra-ui/react";
import { useGame } from "../../context/GameContext";

const Countdown = ({ msToGo }) => {
	const n = Math.ceil(msToGo / 1000);
	return <Heading size="6xl">{n > 0 ? n : "GO!"}</Heading>;
};

const hintText = (g, challenge) => {
	if (g.matched) return "match!";
	const dir = g.delta > 0 ? "too high" : "too low";
	return `${dir} by ${Math.abs(g.delta).toFixed(1)}${challenge.unit}`;
};

// Countdown, then the guess input and the shared live feed.
const GameBoard = () => {
	const { room, phase, msToGo, guesses, uid, busy, error, submitGuess, opponentOnline } = useGame();
	const [text, setText] = useState("");
	const challenge = room.challenge;
	const active = phase === "active";

	const onSubmit = async (e) => {
		e.preventDefault();
		if (!text.trim() || !active) return;
		await submitGuess(text);
		setText("");
	};

	return (
		<VStack gap={5} width="100%" maxWidth="32rem" style={{ color: "var(--weather-text-primary)" }}>
			{challenge && <Heading size="2xl" textAlign="center">{challenge.prompt}</Heading>}
			{phase === "countdown" && <Countdown msToGo={msToGo} />}

			{active && (
				<form onSubmit={onSubmit} style={{ width: "100%" }}>
					<HStack>
						<Input
							autoFocus
							placeholder="Type a city..."
							value={text}
							onChange={(e) => setText(e.target.value)}
						/>
						<Button type="submit" loading={busy} disabled={!text.trim()}>Guess</Button>
					</HStack>
				</form>
			)}
			{error && <Text color="red.400">{error}</Text>}
			{!opponentOnline && <Text color="orange.300">Your opponent seems to be offline.</Text>}

			<VStack width="100%" align="stretch" gap={2}>
				{guesses.map((g) => (
					<Box
						key={g.id}
						style={{ backgroundColor: "var(--weather-input-bg)", borderRadius: "0.75rem", padding: "0.6rem 0.9rem" }}>
						<HStack justifyContent="space-between">
							<Text>
								<b>{g.playerId === uid ? "You" : g.playerName}</b> tried {g.city}
							</Text>
							<Text>
								{g.value.toFixed(1)}{challenge.unit} · {hintText(g, challenge)}
							</Text>
						</HStack>
					</Box>
				))}
			</VStack>
		</VStack>
	);
};

export default GameBoard;

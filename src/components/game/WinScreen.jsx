import { Button, Heading, Text, VStack } from "@chakra-ui/react";
import { useGame } from "../../context/GameContext";

const WinScreen = () => {
	const { room, uid, isHost, busy, start, leave } = useGame();
	const { winner, challenge } = room;
	const won = winner.playerId === uid;

	return (
		<VStack gap={4} style={{ color: "var(--weather-text-primary)" }} textAlign="center">
			<Heading size="6xl">🎉🥳🎈🎊🌈</Heading>
			<Heading size="3xl">{won ? "You win!" : `${winner.playerName} wins!`}</Heading>
			<Text fontSize="xl">
				{winner.city} is {winner.value.toFixed(1)}{challenge.unit} (target {challenge.target}{challenge.unit})
			</Text>
			{isHost ? (
				<Button loading={busy} onClick={() => start(challenge.difficulty)}>Play again</Button>
			) : (
				<Text color="var(--weather-text-secondary)">Waiting for the host to start another round...</Text>
			)}
			<Button variant="ghost" size="sm" onClick={leave}>Leave</Button>
		</VStack>
	);
};

export default WinScreen;

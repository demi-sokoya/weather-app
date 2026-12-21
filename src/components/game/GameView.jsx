import { VStack } from "@chakra-ui/react";
import { useGame } from "../../context/GameContext";
import Lobby from "./Lobby";
import GameBoard from "./GameBoard";
import WinScreen from "./WinScreen";

const GameView = () => {
	const { phase, room } = useGame();
	return (
		<VStack gap={6} paddingY="2rem" paddingX="1rem">
			{phase === "finished" && room?.winner ? (
				<WinScreen />
			) : phase === "countdown" || phase === "active" ? (
				<GameBoard />
			) : (
				<Lobby />
			)}
		</VStack>
	);
};

export default GameView;

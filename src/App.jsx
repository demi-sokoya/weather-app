import { useEffect, useState } from "react";
import { useTemp } from "./context/TempContext";
import Navbar from "./components/Navbar";
import CurrentWeather from "./components/CurrentWeather";
import HourlyForecast from "./components/HourlyForecast";
import DailyForecast from "./components/DailyForecast";
import GameView from "./components/game/GameView";
import { Spacer, VStack, Box, Text } from "@chakra-ui/react";

function App() {
	const { useCurrentLocation, loading, error } = useTemp();
	const [mode, setMode] = useState("weather");

	useEffect(() => {
		useCurrentLocation();
	}, []);

	return (
		<>
			<Navbar
				mode={mode}
				onToggleMode={() => setMode((m) => (m === "weather" ? "game" : "weather"))}
			/>
			<Box h="2rem" />
			<Text color="var(--weather-text-primary)">
				{!loading && error && <p>Error: {error}</p>}
			</Text>
			{mode === "game" ? (
				<GameView />
			) : (
				<>
					<CurrentWeather />
					<Box h="2rem" />
					<HourlyForecast />
					<Box h="2rem" />
					<DailyForecast />
				</>
			)}
		</>
	);
}

export default App;

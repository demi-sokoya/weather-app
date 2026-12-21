import { useEffect } from "react";
import { useTemp } from "./context/TempContext";
import Navbar from "./components/Navbar";
import CurrentWeather from "./components/CurrentWeather";
import HourlyForecast from "./components/HourlyForecast";
import DailyForecast from "./components/DailyForecast";
import { Spacer, VStack, Box, Text } from "@chakra-ui/react";

function App() {
	const { useCurrentLocation, loading, error, notice } = useTemp();

	useEffect(() => {
		useCurrentLocation();
	}, []);

	return (
		<>
			<Navbar />
			<Box h="2rem" />
			<Text color="var(--weather-text-primary)">
				{!loading && error && <p>Error: {error}</p>}
			</Text>
			{notice && (
				<Text className="weather-notice" role="status">
					{notice}
				</Text>
			)}
			<CurrentWeather />
			<Box h="2rem" />
			<HourlyForecast />
			<Box h="2rem" />
			<DailyForecast />
		</>
	);
}

export default App;

import { createContext, useContext, useEffect, useState } from "react";

const TempContext = createContext(null);

const DEFAULT_LOCATION = {
	cityName: "London",
	countryName: "GB",
	coords: { lat: 51.5074, lon: -0.1278 },
};

export const TempProvider = ({ children }) => {
	const [unit, setUnit] = useState("C");
	const [location, setLocation] = useState({
		cityName: "",
		countryName: "",
		coords: { lat: null, lon: null },
	});
	const [weather, setWeather] = useState(null);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState(null);
	const [notice, setNotice] = useState(null);

	const toggleUnit = () => setUnit((u) => (u === "C" ? "F" : "C"));

	const convert = (celsius) =>
		unit === "C" ? Math.round(celsius) : Math.round((celsius * 9) / 5 + 32);

	// Any explicit location choice (search, geolocate) clears the fallback notice.
	const selectLocation = (next) => {
		setNotice(null);
		setLocation(next);
	};

	const fallbackToDefault = (reason) => {
		setNotice(`${reason}. Showing ${DEFAULT_LOCATION.cityName}, UK instead.`);
		setLocation({ ...DEFAULT_LOCATION });
	};

	const useCurrentLocation = () => {
		if (!navigator.geolocation) {
			fallbackToDefault("Geolocation isn't supported by this browser");
			return;
		}
		setNotice(null);
		setLoading(true);
		navigator.geolocation.getCurrentPosition(
			({ coords: { latitude, longitude } }) => {
				fetch(
					`https://api.openweathermap.org/geo/1.0/reverse?lat=${latitude}&lon=${longitude}&limit=1&appid=${import.meta.env.VITE_WEATHER_KEY}`,
				)
					.then((res) => res.json())
					.then((data) => {
						setLocation({
							cityName: data[0].name ?? "Your location",
							coords: { lat: latitude, lon: longitude },
						});
					})
					.catch(() => {
						setLocation({
							cityName: "Your location",
							coords: { lat: latitude, lon: longitude },
						});
					});
			},
			() => fallbackToDefault("Location access denied"),
		);
	};

	useEffect(() => {
		if (!location.coords.lat || !location.coords.lon) return;
		setLoading(true);
		setError(null);

		fetch(
			`https://api.openweathermap.org/data/3.0/onecall?lat=${location.coords.lat}&lon=${location.coords.lon}&units=metric&appid=${import.meta.env.VITE_WEATHER_KEY}`,
		)
			.then((res) => {
				if (!res.ok) throw new Error("Weather not found");
				return res.json();
			})
			.then(
				(data) =>
					new Promise((resolve) => setTimeout(() => resolve(data), 1000)),
			)
			.then((data) => setWeather(data))
			.catch((err) => setError(err.message))
			.finally(() => setLoading(false));
	}, [location]);

	return (
		<TempContext.Provider
			value={{
				unit,
				toggleUnit,
				convert,
				weather,
				location,
				setLocation: selectLocation,
				useCurrentLocation,
				loading,
				error,
				notice,
			}}>
			{children}
		</TempContext.Provider>
	);
};

export const useTemp = () => {
	const ctx = useContext(TempContext);
	if (!ctx) throw new Error("useTemp must be used inside TempProvider");
	return ctx;
};

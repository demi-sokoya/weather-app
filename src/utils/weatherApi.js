const KEY = import.meta.env.VITE_WEATHER_KEY;
const TTL_MS = 10 * 60 * 1000;
const cache = new Map();

const cacheKey = (lat, lon) => `${lat.toFixed(2)},${lon.toFixed(2)}`;

// Resolve a typed city name to the best geocoding hit, or null.
export async function geocodeCity(query) {
	const q = query.trim();
	if (!q) return null;
	const res = await fetch(
		`https://api.openweathermap.org/geo/1.0/direct?q=${encodeURIComponent(q)}&limit=1&appid=${KEY}`,
	);
	if (!res.ok) throw new Error("Could not look up that city");
	const data = await res.json();
	if (!data.length) return null;
	const { name, state, country, lat, lon } = data[0];
	return { name, state, country, lat, lon };
}

// Current conditions (metric). Cached ~10 min per location to limit API calls.
export async function fetchCurrent(lat, lon) {
	const key = cacheKey(lat, lon);
	const hit = cache.get(key);
	if (hit && Date.now() - hit.at < TTL_MS) return hit.value;

	const res = await fetch(
		`https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${KEY}`,
	);
	if (!res.ok) throw new Error("Weather not found");
	const w = await res.json();
	const value = {
		temp: w.main.temp,
		feelsLike: w.main.feels_like,
		humidity: w.main.humidity,
		windKmh: w.wind.speed * 3.6,
		description: w.weather[0].description,
	};
	cache.set(key, { at: Date.now(), value });
	return value;
}

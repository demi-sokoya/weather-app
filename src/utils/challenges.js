import { SEED_CITIES } from "./seedCities";
import { fetchCurrent } from "./weatherApi";

export const DIFFICULTIES = { easy: 3, normal: 1, hard: 0.5 };

// A challenge type: how to build a target, read the value from a weather
// reading, and decide whether a value matches. Add humidity/wind/forecast here.
export const CHALLENGE_TYPES = {
	current_temp: {
		unit: "°C",
		extract: (w) => w.temp,
		generate: (w, difficulty) => {
			const target = Math.round(w.temp);
			const tolerance = DIFFICULTIES[difficulty] ?? DIFFICULTIES.normal;
			return {
				type: "current_temp",
				difficulty,
				target,
				tolerance,
				unit: "°C",
				prompt: `Find a city at ${target}°C`,
			};
		},
		matches: (value, c) => Math.abs(value - c.target) <= c.tolerance,
	},
};

// Picks a random seed city and builds a challenge from its live reading.
// The seed city is intentionally not part of the returned object.
export async function pickChallenge(difficulty = "normal", type = "current_temp") {
	const def = CHALLENGE_TYPES[type];
	const city = SEED_CITIES[Math.floor(Math.random() * SEED_CITIES.length)];
	const weather = await fetchCurrent(city.lat, city.lon);
	return def.generate(weather, difficulty);
}

export const readValue = (challenge, weather) =>
	CHALLENGE_TYPES[challenge.type].extract(weather);

export const isMatch = (challenge, value) =>
	CHALLENGE_TYPES[challenge.type].matches(value, challenge);

// Signed delta from the target plus a label.
export function hintFor(challenge, value) {
	const delta = value - challenge.target;
	if (Math.abs(delta) <= challenge.tolerance) return { delta, label: "match" };
	return { delta, label: delta > 0 ? "too high" : "too low" };
}

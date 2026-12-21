import { initializeApp } from "firebase/app";
import { getAuth, signInAnonymously } from "firebase/auth";
import { getDatabase } from "firebase/database";

const env = import.meta.env;

export const firebaseConfigured = Boolean(env.VITE_FIREBASE_API_KEY && env.VITE_FIREBASE_DATABASE_URL);

const app = firebaseConfigured
	? initializeApp({
			apiKey: env.VITE_FIREBASE_API_KEY,
			authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
			databaseURL: env.VITE_FIREBASE_DATABASE_URL,
			projectId: env.VITE_FIREBASE_PROJECT_ID,
			appId: env.VITE_FIREBASE_APP_ID,
		})
	: null;

export const auth = app ? getAuth(app) : null;
export const db = app ? getDatabase(app) : null;

// Anonymous sign-in gives each player a stable uid without an account.
export async function ensureUser() {
	if (!auth) throw new Error("Firebase is not configured");
	if (auth.currentUser) return auth.currentUser.uid;
	const cred = await signInAnonymously(auth);
	return cred.user.uid;
}

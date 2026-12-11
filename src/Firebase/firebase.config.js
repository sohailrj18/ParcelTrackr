import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

export const demoMode =
    import.meta.env.VITE_DEMO_MODE === "true" ||
    !import.meta.env.VITE_DEMO_MODE ||
    import.meta.env.VITE_DEMO_MODE === undefined ||
    (import.meta.env.DEV && import.meta.env.VITE_DEMO_MODE !== "false");

const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const missingConfig = Object.entries(firebaseConfig)
    .filter(([, value]) => !value)
    .map(([key]) => key);

if (!demoMode && missingConfig.length > 0) {
    throw new Error(
        `Missing Firebase configuration: ${missingConfig.join(", ")}. ` +
        "Set the corresponding VITE_FIREBASE_* values in your .env file."
    );
}

export const app = demoMode ? null : initializeApp(firebaseConfig);
export const auth = app ? getAuth(app) : null;
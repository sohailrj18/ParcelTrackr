const configuredApiUrl = import.meta.env.VITE_API_URL?.trim().replace(/\/+$/, "");

if (import.meta.env.PROD && !configuredApiUrl) {
  throw new Error(
    "VITE_API_URL is required in production. Set it to the public URL of the ParcelTrackr API."
  );
}

export const API_BASE_URL = configuredApiUrl || "http://localhost:5000";

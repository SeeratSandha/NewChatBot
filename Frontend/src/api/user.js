// src/api/user.js
// Talks to the backend for profile data (display name, avatar, theme).
import { authedFetch } from "./session";

export async function getProfile() {
  try {
    return await authedFetch("/api/user/profile");
  } catch (err) {
    console.error("getProfile failed:", err.message);
    return null;
  }
}

export async function updateProfile({ displayName, avatar, theme } = {}) {
  try {
    await authedFetch("/api/user/profile", {
      method: "PATCH",
      body: JSON.stringify({ displayName, avatar, theme }),
    });
    return true;
  } catch (err) {
    console.error("updateProfile failed:", err.message);
    return false;
  }
}

import { createRemoteJWKSet, jwtVerify } from "jose";

// Matches the Firebase project in Frontend/src/firebase.js — this is public info,
// not a secret, so no service account or setup step is needed here.
const FIREBASE_PROJECT_ID = "nexi-chat";

// Google's public signing keys for Firebase Auth ID tokens. Fetched over the
// network and cached automatically by jose — no credentials required.
const JWKS = createRemoteJWKSet(
  new URL("https://www.googleapis.com/robot/v1/metadata/jwk/securetoken@system.gserviceaccount.com")
);

// Verifies the Firebase ID token sent as "Authorization: Bearer <token>"
export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: "Missing auth token" });

  try {
    const { payload } = await jwtVerify(token, JWKS, {
      issuer: `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`,
      audience: FIREBASE_PROJECT_ID,
    });
    req.uid = payload.user_id || payload.sub;
    next();
  } catch (err) {
    console.error(`❌ auth failed: ${req.method} ${req.originalUrl} — ${err.message}`);
    return res.status(401).json({ error: "Invalid or expired auth token" });
  }
}

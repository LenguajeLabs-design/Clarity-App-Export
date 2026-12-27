import type { RequestHandler } from "express";
import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";

// Google's public keys for Firebase sign-in tokens. Fetched and cached by jose.
const firebaseKeys = createRemoteJWKSet(
  new URL("https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"),
);

interface Options {
  projectId?: string;
  /** Lower-case emails. When empty, any signed-in Clarity user is allowed. */
  allowedEmails?: string[];
  keys?: JWTVerifyGetKey;
}

/** Allows a request only with a valid Google sign-in from Clarity's own Firebase project. */
export function requireFirebaseUser({ projectId, allowedEmails = [], keys = firebaseKeys }: Options): RequestHandler {
  return async (req, res, next) => {
    if (!projectId) {
      console.error("[auth] FIREBASE_PROJECT_ID is not set, so AI requests are refused.");
      res.status(503).json({ error: "AI Brain Dump is not set up yet." });
      return;
    }

    const token = /^Bearer (\S+)$/.exec(req.get("authorization") ?? "")?.[1];
    if (!token) {
      res.status(401).json({ error: "Sign in to use AI Brain Dump." });
      return;
    }

    try {
      const { payload } = await jwtVerify(token, keys, {
        algorithms: ["RS256"],
        audience: projectId,
        issuer: `https://securetoken.google.com/${projectId}`,
        requiredClaims: ["sub", "exp"],
      });
      if (!payload.sub) throw new Error("Missing user");

      if (allowedEmails.length > 0) {
        const email = payload["email_verified"] === true ? String(payload["email"] ?? "").toLowerCase() : "";
        if (!allowedEmails.includes(email)) {
          res.status(403).json({ error: "AI Brain Dump is not available for this account." });
          return;
        }
      }

      res.locals["userId"] = payload.sub;
      next();
    } catch {
      res.status(401).json({ error: "Your sign-in has expired. Refresh the page and try again." });
    }
  };
}

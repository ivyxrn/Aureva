import { createRemoteJWKSet, jwtVerify } from "jose";
import { supabase, supabaseUrl } from "../config/supabase.js";

let cachedJwks = null;

function getJwks() {
  if (!supabaseUrl) return null;
  if (!cachedJwks) {
    const jwksUrl = new URL(`${supabaseUrl}/auth/v1/.well-known/jwks.json`);
    cachedJwks = createRemoteJWKSet(jwksUrl, {
      cacheMaxAge: 10 * 60 * 1000, // Cache public keys for 10 minutes
      cooldownDuration: 30 * 1000,
    });
  }
  return cachedJwks;
}

/**
 * Verifies Supabase Bearer JWTs locally via cached JWKS public keys first
 * (sub-millisecond, zero Supabase Auth round-trip), falling back to
 * supabase.auth.getUser(token) only when asymmetric JWKS isn't applicable.
 */
export async function authMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization || "";
    const [scheme, token] = authHeader.split(" ");

    if (scheme !== "Bearer" || !token) {
      return res
        .status(401)
        .json({ error: "Missing or invalid authorization token." });
    }

    const jwks = getJwks();
    if (jwks) {
      try {
        const { payload } = await jwtVerify(token, jwks, {
          issuer: `${supabaseUrl}/auth/v1`,
          audience: "authenticated",
        });

        if (typeof payload.sub === "string" && payload.sub) {
          req.user = {
            id: payload.sub,
            email: typeof payload.email === "string" ? payload.email : undefined,
            role: typeof payload.role === "string" ? payload.role : "authenticated",
            user_metadata:
              payload.user_metadata && typeof payload.user_metadata === "object"
                ? payload.user_metadata
                : {},
          };
          req.accessToken = token;
          return next();
        }
      } catch (jwksErr) {
        // Reject immediately if token is explicitly expired or tampered
        const code = jwksErr?.code || "";
        if (
          code === "ERR_JWT_EXPIRED" ||
          code === "ERR_JWS_SIGNATURE_VERIFICATION_FAILED" ||
          code === "ERR_JWT_CLAIM_VALIDATION_FAILED"
        ) {
          return res
            .status(401)
            .json({ error: "Invalid or expired session token." });
        }
        // Otherwise (e.g. legacy HS256 token not in JWKS), fall back to getUser()
      }
    }

    if (!supabase) {
      return res
        .status(401)
        .json({ error: "Invalid or expired session token." });
    }

    const { data, error } = await supabase.auth.getUser(token);
    if (error || !data?.user) {
      return res
        .status(401)
        .json({ error: "Invalid or expired session token." });
    }

    req.user = data.user;
    req.accessToken = token;
    return next();
  } catch (err) {
    console.error("Auth middleware error:", err);
    return res.status(401).json({ error: "Unauthorized." });
  }
}

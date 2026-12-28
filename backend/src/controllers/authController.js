import { supabase } from "../config/supabase.js";

const REFRESH_COOKIE_NAME = "aureva_refresh_token";
const REFRESH_COOKIE_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

function setRefreshCookie(res, refreshToken) {
  if (!refreshToken) return;
  res.cookie(REFRESH_COOKIE_NAME, refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth",
    maxAge: REFRESH_COOKIE_MAX_AGE_MS,
  });
}

function clearRefreshCookie(res) {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/auth",
  });
}

function mapAuthErrorStatus(message = "") {
  const lower = message.toLowerCase();
  if (lower.includes("already registered") || lower.includes("already exists")) {
    return 409;
  }
  if (lower.includes("email not confirmed")) {
    return 403;
  }
  if (lower.includes("invalid login credentials")) {
    return 401;
  }
  if (lower.includes("rate limit") || lower.includes("too many requests")) {
    return 429;
  }
  return 400;
}

export async function signup(req, res) {
  try {
    const { email, password, fullName, full_name, gender, city, location } =
      req.body ?? {};

    const normalizedEmail = typeof email === "string" ? email.trim() : "";
    if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      return res.status(400).json({ error: "Please provide a valid email address." });
    }

    if (typeof password !== "string" || password.length < 6) {
      return res
        .status(400)
        .json({ error: "Password must be at least 6 characters long." });
    }

    const resolvedName =
      typeof fullName === "string"
        ? fullName.trim()
        : typeof full_name === "string"
          ? full_name.trim()
          : "";

    const metadata = {};
    if (resolvedName) metadata.full_name = resolvedName;
    if (typeof gender === "string" && gender.trim()) {
      metadata.gender = gender.trim();
    }
    if (location && typeof location === "object") {
      metadata.location = location;
      if (typeof location.city === "string" && location.city.trim()) {
        metadata.city = location.city.trim();
      }
    } else if (typeof city === "string" && city.trim()) {
      metadata.city = city.trim();
    }

    const { data, error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password,
      options: {
        data: metadata,
      },
    });

    if (error) {
      return res
        .status(mapAuthErrorStatus(error.message))
        .json({ error: error.message });
    }

    // Supabase returns an empty identities array when email confirmation is on
    // and the email is already registered.
    if (
      data.user &&
      Array.isArray(data.user.identities) &&
      data.user.identities.length === 0
    ) {
      return res.status(409).json({
        error: "An account with this email already exists. Try logging in instead.",
      });
    }

    const needsVerification = Boolean(data.user && !data.session);
    if (data.session?.refresh_token) {
      setRefreshCookie(res, data.session.refresh_token);
    }

    return res.status(201).json({
      user: data.user,
      session: data.session,
      accessToken: data.session?.access_token ?? null,
      needsVerification,
      message: needsVerification
        ? "Account created. Please check your email inbox to confirm your address before signing in."
        : "Account created successfully.",
    });
  } catch (err) {
    console.error("Signup error:", err);
    return res.status(500).json({ error: "Unable to create account right now." });
  }
}

export async function login(req, res) {
  try {
    const { email, password } = req.body ?? {};

    const normalizedEmail = typeof email === "string" ? email.trim() : "";
    if (!normalizedEmail || typeof password !== "string" || !password) {
      return res
        .status(400)
        .json({ error: "Email and password are required." });
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    if (error) {
      return res
        .status(mapAuthErrorStatus(error.message))
        .json({ error: error.message });
    }

    if (data.session?.refresh_token) {
      setRefreshCookie(res, data.session.refresh_token);
    }

    return res.status(200).json({
      user: data.user,
      session: data.session,
      accessToken: data.session?.access_token ?? null,
    });
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({ error: "Unable to sign in right now." });
  }
}

export async function logout(_req, res) {
  try {
    clearRefreshCookie(res);
    if (supabase) {
      const { error } = await supabase.auth.signOut();
      if (error) {
        return res.status(400).json({ error: error.message });
      }
    }
    return res.status(200).json({ message: "Signed out successfully." });
  } catch (err) {
    console.error("Logout error:", err);
    return res.status(500).json({ error: "Unable to sign out right now." });
  }
}

export async function getMe(req, res) {
  res.setHeader("Cache-Control", "private, max-age=30");
  return res.status(200).json({ user: req.user });
}

export async function refreshSession(req, res) {
  try {
    const cookieToken =
      typeof req.cookies?.[REFRESH_COOKIE_NAME] === "string"
        ? req.cookies[REFRESH_COOKIE_NAME].trim()
        : "";
    const bodyToken =
      typeof req.body?.refreshToken === "string"
        ? req.body.refreshToken.trim()
        : "";
    const refreshToken = cookieToken || bodyToken;

    if (!refreshToken) {
      return res.status(400).json({ error: "Refresh token is required." });
    }

    const { data, error } = await supabase.auth.refreshSession({
      refresh_token: refreshToken,
    });

    if (error || !data?.session) {
      clearRefreshCookie(res);
      return res.status(401).json({
        error: "Session expired. Please sign in again.",
      });
    }

    if (data.session.refresh_token) {
      setRefreshCookie(res, data.session.refresh_token);
    }

    return res.status(200).json({
      user: data.user,
      session: data.session,
      accessToken: data.session.access_token,
    });
  } catch (err) {
    console.error("Refresh session error:", err);
    return res.status(401).json({ error: "Unable to refresh session." });
  }
}


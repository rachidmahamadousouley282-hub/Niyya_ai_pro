"use strict";

const express = require("express");
const cors = require("cors");
const path = require("path");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");

const authRoutes = require("./routes/auth.routes");
const characterRoutes = require("./routes/characters.routes");
const chatRoutes = require("./routes/chat.routes");
const quotaRoutes = require("./routes/quota.routes");
const favoritesRoutes = require("./routes/favorites.routes");
const adminRoutes = require("./routes/admin.routes");
const communityRoutes = require("./routes/community.routes");
const settingsRoutes = require("./routes/settings.routes");
const supportRoutes = require("./routes/support.routes");
const supportAdminRoutes = require("./routes/support-admin.routes");
const analyticsRoutes = require("./routes/analytics.routes");
const teamRoutes = require("./routes/team.routes");
const adsRoutes = require("./routes/ads.routes");
const providerEngine = require("./engines/provider.engine");
const { getUnityAdsHealth } = require("./engines/ads-health.engine");

const app = express();

app.disable("x-powered-by");

// Capacitor Android runs the bundled UI at https://localhost. Allow only that
// exact app origin for credentialed API requests; never use a wildcard origin.
const nativeAppOrigins = new Set(
  String(process.env.CAPACITOR_APP_ORIGINS || "https://localhost")
    .split(",")
    .map(origin => origin.trim())
    .filter(Boolean)
);

app.use(cors({
  origin(origin, callback) {
    if (!origin || nativeAppOrigins.has(origin)) return callback(null, true);
    return callback(null, false);
  },
  credentials: true,
  methods: ["GET", "HEAD", "POST", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Accept", "Content-Type"],
  maxAge: 86400,
  optionsSuccessStatus: 204
}));

// The app origin is explicitly allowlisted above. Normalize it only after
// CORS has checked it so the existing same-origin/CSRF guards remain active
// for every other origin and continue protecting website traffic.
app.use((req, res, next) => {
  const origin = req.get("origin");
  if (origin && nativeAppOrigins.has(origin)) {
    req.headers.origin = `${req.protocol}://${req.get("host")}`;
    req.headers["sec-fetch-site"] = "same-origin";
  }
  return next();
});

// Render termine TLS et transmet l'adresse cliente via X-Forwarded-For.
// Un seul proxy de confiance évite l'erreur express-rate-limit sans faire confiance à toute la chaîne.
app.set("trust proxy", 1);

app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false
}));

app.use(express.json({ limit: "3mb" }));

app.use(express.urlencoded({
  extended: false,
  limit: "1mb"
}));

app.use(express.static(path.join(__dirname, "../public")));

const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    error: "Trop de requêtes. Réessaie dans quelques minutes."
  }
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    error: "Trop de tentatives. Réessaie dans quelques minutes."
  }
});

app.use("/api", generalLimiter);

// Only throttle endpoints that create or authenticate sessions. Read-only session
// checks are used during normal navigation and must not consume login attempts.
app.use("/api/auth", (req, res, next) => {
  const protectedAuthActions = new Set(["/login", "/guest", "/register"]);
  if (req.method === "POST" && protectedAuthActions.has(req.path)) {
    return authLimiter(req, res, next);
  }
  return next();
});

app.get("/api/health", (req, res) => {
  return res.status(200).json({
    status: "ok",
    application: "CHARIT.AI V2",
    message: "Le serveur fonctionne."
  });
});

// Exposes operational status only. Never returns provider credentials.
app.get("/api/health/ads", (req, res) => {
  const ads = getUnityAdsHealth(process.env.UNITYADS_S2S_SECRET);
  return res.status(ads.secretConfigured ? 200 : 503).json({
    status: ads.status,
    application: "CHARIT.AI V2",
    ads
  });
});

app.get("/api/health/ai", (req, res) => {
  try {
    const provider = providerEngine.getProviderStatus();
    return res.status(provider.ready ? 200 : 503).json({
      status: provider.ready ? "ok" : "unavailable",
      application: "CHARIT.AI V2",
      ai: {
        provider: provider.provider,
        model: provider.model,
        configured: provider.configured,
        mode: provider.mode,
        blocked: provider.blocked,
        reason: provider.reason
      }
    });
  } catch {
    return res.status(503).json({
      status: "unavailable",
      application: "CHARIT.AI V2",
      ai: {
        provider: "unknown",
        configured: false,
        blocked: true,
        reason: "La configuration IA est invalide."
      }
    });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/characters", characterRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/quota", quotaRoutes);
app.use("/api/favorites", favoritesRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/community", communityRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/support", supportRoutes);
app.use("/api/admin/support", supportAdminRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/team", teamRoutes);
app.use("/api/ads", adsRoutes);

app.use("/api", (req, res) => {
  return res.status(404).json({
    error: "Route API introuvable."
  });
});

app.use((err, req, res, next) => {
  console.error("Erreur serveur :", err.message);

  return res.status(500).json({
    error: "Une erreur interne est survenue."
  });
});

module.exports = app;

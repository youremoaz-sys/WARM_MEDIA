import path from "node:path";
import { fileURLToPath } from "node:url";
import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import { createClient } from "@supabase/supabase-js";

const root = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(root, ".env") });
const app = express();
const port = Number(process.env.PORT || 3000);
const supabaseUrl = process.env.SUPABASE_URL;
const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const serviceClient = supabaseUrl && serviceRoleKey
  ? createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    })
  : null;
const allowedOrigins = new Set(
  (process.env.CORS_ORIGINS || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
);

if (!supabaseUrl || !publishableKey) {
  throw new Error("SUPABASE_URL and SUPABASE_PUBLISHABLE_KEY are required.");
}

app.disable("x-powered-by");
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
  }),
);
app.use(
  "/api",
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error("Origin is not allowed by CORS."));
    },
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Authorization", "Content-Type"],
  }),
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 120,
    standardHeaders: "draft-7",
    legacyHeaders: false,
  }),
);
app.use(express.json({ limit: "64kb" }));

function clientForAccessToken(accessToken) {
  return createClient(supabaseUrl, publishableKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
    global: {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  });
}

const asyncHandler = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

const authenticatedClient = asyncHandler(async (req, res, next) => {
  const authorization = req.get("authorization") || "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }

  const client = clientForAccessToken(match[1]);
  const { data, error } = await client.auth.getUser(match[1]);
  if (error || !data.user) {
    res.status(401).json({ error: "The access token is invalid or expired." });
    return;
  }
  req.supabase = client;
  req.user = data.user;
  next();
});

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.get("/api/me", authenticatedClient, asyncHandler(async (req, res) => {
  const { data, error } = await req.supabase
    .from("wm_profiles")
    .select("user_id,display_name,avatar_path,created_at")
    .eq("user_id", req.user.id)
    .maybeSingle();

  if (error) {
    res.status(500).json({ error: "Could not load the account profile." });
    return;
  }
  res.json({ user: { id: req.user.id, email: req.user.email }, profile: data });
}));

app.get("/api/admin/users", authenticatedClient, asyncHandler(async (req, res) => {
  const { data, error } = await req.supabase.rpc("wm_admin_list_users");
  if (error) {
    if (error.code === "42501") {
      res.status(403).json({ error: "Administrator access required." });
      return;
    }
    console.error("Admin user listing failed:", error.message);
    res.status(500).json({ error: "Could not load the user list." });
    return;
  }
  const ids = (data || []).map((user) => user.user_id);
  const { data: profiles, error: profileError } = ids.length
    ? await req.supabase.from("wm_user_moderation").select("user_id").in("user_id", ids)
    : { data: [], error: null };
  if (profileError) {
    console.error("Admin profile status listing failed:", profileError.message);
    res.status(500).json({ error: "Could not load user moderation status." });
    return;
  }
  const blocked = new Set((profiles || []).map((profile) => profile.user_id));
  res.json({ users: (data || []).map((user) => ({ ...user, is_blocked: blocked.has(user.user_id) })) });
}));

app.post("/api/admin/users/:userId/block", authenticatedClient, asyncHandler(async (req, res) => {
  const userId = req.params.userId;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId)) {
    res.status(400).json({ error: "A valid user ID is required." });
    return;
  }
  if (typeof req.body?.blocked !== "boolean") {
    res.status(400).json({ error: "The blocked flag must be a boolean." });
    return;
  }
  const { data: isAdmin, error: adminError } = await req.supabase.rpc("wm_is_admin", {
    check_user_id: req.user.id,
  });
  if (adminError || !isAdmin) {
    res.status(403).json({ error: "Administrator access required." });
    return;
  }
  if (!serviceClient) {
    res.status(503).json({ error: "User blocking requires SUPABASE_SERVICE_ROLE_KEY on the server." });
    return;
  }
  if (req.body.blocked && userId === req.user.id) {
    res.status(400).json({ error: "You cannot block your own account." });
    return;
  }

  const { data: target, error: targetError } = await serviceClient.auth.admin.getUserById(userId);
  if (targetError || !target.user) {
    res.status(404).json({ error: "User not found." });
    return;
  }
  const { data: previousModeration, error: moderationReadError } = await serviceClient
    .from("wm_user_moderation")
    .select("user_id,blocked_by")
    .eq("user_id", userId)
    .maybeSingle();
  if (moderationReadError) {
    console.error("User moderation lookup failed:", moderationReadError.message);
    res.status(500).json({ error: "Could not read the user's access status." });
    return;
  }
  const moderationChange = req.body.blocked
    ? await serviceClient.from("wm_user_moderation").upsert({
        user_id: userId,
        blocked_by: req.user.id,
        updated_at: new Date().toISOString(),
      })
    : await serviceClient.from("wm_user_moderation").delete().eq("user_id", userId);
  if (moderationChange.error) {
    console.error("User moderation update failed:", moderationChange.error.message);
    res.status(500).json({ error: "Could not update the user's access status." });
    return;
  }

  const { error: authError } = await serviceClient.auth.admin.updateUserById(userId, {
    ban_duration: req.body.blocked ? "876000h" : "none",
  });
  if (authError) {
    const rollback = previousModeration
      ? await serviceClient.from("wm_user_moderation").upsert(previousModeration)
      : await serviceClient.from("wm_user_moderation").delete().eq("user_id", userId);
    const rollbackError = rollback.error;
    if (rollbackError) console.error("User moderation rollback failed:", rollbackError.message);
    console.error("Supabase Auth user moderation failed:", authError.message);
    res.status(502).json({ error: "Supabase Auth could not update the user's access status." });
    return;
  }
  res.json({ user_id: userId, is_blocked: req.body.blocked });
}));

app.get(["/", "/index.html"], (_req, res) => {
  res.sendFile(path.join(root, "index.html"));
});
app.get("/admin.html", (_req, res) => {
  res.sendFile(path.join(root, "admin.html"));
});
app.get("/legal.html", (_req, res) => {
  res.sendFile(path.join(root, "legal.html"));
});
app.use(
  "/css",
  express.static(path.join(root, "css"), {
    dotfiles: "ignore",
    etag: true,
    fallthrough: true,
    maxAge: "1h",
  }),
);
app.use(
  "/js",
  express.static(path.join(root, "js"), {
    dotfiles: "ignore",
    etag: true,
    fallthrough: true,
    maxAge: "1h",
  }),
);
app.get("/hm-logo.svg", (_req, res) => {
  res.sendFile(path.join(root, "hm-logo.svg"));
});

app.use((error, _req, res, _next) => {
  if (error.message === "Origin is not allowed by CORS.") {
    res.status(403).json({ error: "Origin is not allowed." });
    return;
  }
  console.error("Request failed:", error.message);
  res.status(500).json({ error: "The request could not be completed." });
});

app.listen(port, "0.0.0.0", () => {
  console.log(`Z MEDIA listening on port ${port}`);
});

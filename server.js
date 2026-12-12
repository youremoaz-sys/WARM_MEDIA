import path from "node:path";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import cors from "cors";
import compression from "compression";
import dotenv from "dotenv";
import express from "express";
import { rateLimit } from "express-rate-limit";
import helmet from "helmet";
import { createClient } from "@supabase/supabase-js";
import WebSocket from "ws";

const root = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(root, ".env") });
const app = express();
const port = Number(process.env.PORT || 3000);
const supabaseUrl = process.env.SUPABASE_URL;
const publishableKey = process.env.SUPABASE_PUBLISHABLE_KEY;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const sharingClient = supabaseUrl && publishableKey
  ? createClient(supabaseUrl, publishableKey, {
      auth: { autoRefreshToken: false, persistSession: false },
      realtime: { transport: WebSocket },
    })
  : null;
const serviceClient = supabaseUrl && serviceRoleKey
  ? createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
      realtime: { transport: WebSocket },
    })
  : null;
const allowedOrigins = new Set(
  (process.env.CORS_ORIGINS || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
);

app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(compression());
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
      callback(null, !origin || allowedOrigins.has(origin));
    },
    methods: ["GET", "POST", "OPTIONS"],
    allowedHeaders: ["Authorization", "Content-Type"],
  }),
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 120,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    handler(_req, res) {
      res.status(429).json({ error: "طلبات كثيرة. حاول مجددًا بعد قليل." });
    },
  }),
);
app.use(express.json({ limit: "64kb" }));

function requireSupabaseConfig(res) {
  if (supabaseUrl && publishableKey) return true;
  res.status(503).json({ error: "الخادم غير مُعدّ للاتصال بخدمة الحسابات. أضف إعدادات Supabase إلى البيئة." });
  return false;
}

function clientForAccessToken(accessToken) {
  return createClient(supabaseUrl, publishableKey, {
    auth: {
      autoRefreshToken: false,
      detectSessionInUrl: false,
      persistSession: false,
    },
    realtime: { transport: WebSocket },
    global: {
      headers: { Authorization: `Bearer ${accessToken}` },
    },
  });
}

const asyncHandler = (handler) => (req, res, next) => {
  Promise.resolve(handler(req, res, next)).catch(next);
};

function escapeAttribute(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function replaceMeta(html, attribute, key, value) {
  const pattern = new RegExp(`(<meta\\s+${attribute}="${key}"\\s+content=")[^"]*(")`);
  return html.replace(pattern, (_match, prefix, suffix) => `${prefix}${escapeAttribute(value)}${suffix}`);
}

function articleDescription(article) {
  const body = String(article.body || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return (body || article.title || "Z MEDIA").slice(0, 200);
}

function articlePermalink(origin, articleId) {
  const url = new URL("/", origin);
  url.searchParams.set("article", articleId);
  return url.href;
}

const indexHtml = readFile(path.join(root, "index.html"), "utf8");

const authenticatedClient = asyncHandler(async (req, res, next) => {
  if (!requireSupabaseConfig(res)) return;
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
  res.json({ status: "ok", supabaseConfigured: Boolean(supabaseUrl && publishableKey) });
});

app.get("/api/me", authenticatedClient, asyncHandler(async (req, res) => {
  const { data, error } = await req.supabase
    .from("wm_profiles")
    .select("user_id,display_name,avatar_path,created_at")
    .eq("user_id", req.user.id)
    .maybeSingle();

  if (error) {
    console.error("Profile lookup failed:", error.message);
    res.status(500).json({ error: "تعذر تحميل بيانات الحساب." });
    return;
  }
  res.json({ user: { id: req.user.id, email: req.user.email }, profile: data });
}));

app.get("/api/admin/users", authenticatedClient, asyncHandler(async (req, res) => {
  const { data, error } = await req.supabase.rpc("wm_admin_list_users");
  if (error) {
    if (error.code === "42501") {
      res.status(403).json({ error: "يلزم تسجيل الدخول بحساب مسؤول." });
      return;
    }
    console.error("Admin user listing failed:", error.message);
    res.status(500).json({ error: "تعذر تحميل قائمة المستخدمين." });
    return;
  }
  const ids = (data || []).map((user) => user.user_id);
  const { data: profiles, error: profileError } = ids.length
    ? await req.supabase.from("wm_user_moderation").select("user_id").in("user_id", ids)
    : { data: [], error: null };
  if (profileError) {
    console.error("Admin profile status listing failed:", profileError.message);
    res.status(500).json({ error: "تعذر تحميل حالة المستخدمين." });
    return;
  }
  const blocked = new Set((profiles || []).map((profile) => profile.user_id));
  res.json({ users: (data || []).map((user) => ({ ...user, is_blocked: blocked.has(user.user_id) })) });
}));

app.post("/api/admin/users/:userId/block", authenticatedClient, asyncHandler(async (req, res) => {
  const userId = req.params.userId;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId)) {
    res.status(400).json({ error: "معرّف المستخدم غير صالح." });
    return;
  }
  if (typeof req.body?.blocked !== "boolean") {
    res.status(400).json({ error: "حالة الحظر المطلوبة غير صالحة." });
    return;
  }
  const { data: isAdmin, error: adminError } = await req.supabase.rpc("wm_is_admin", {
    check_user_id: req.user.id,
  });
  if (adminError || !isAdmin) {
    res.status(403).json({ error: "يلزم تسجيل الدخول بحساب مسؤول." });
    return;
  }
  if (!serviceClient) {
    res.status(503).json({ error: "حظر المستخدمين غير مُعدّ. أضف مفتاح الإدارة إلى بيئة الخادم." });
    return;
  }
  if (req.body.blocked && userId === req.user.id) {
    res.status(400).json({ error: "لا يمكنك حظر حسابك الحالي." });
    return;
  }

  const { data: target, error: targetError } = await serviceClient.auth.admin.getUserById(userId);
  if (targetError || !target.user) {
    res.status(404).json({ error: "المستخدم غير موجود." });
    return;
  }
  const { data: previousModeration, error: moderationReadError } = await serviceClient
    .from("wm_user_moderation")
    .select("user_id,blocked_by")
    .eq("user_id", userId)
    .maybeSingle();
  if (moderationReadError) {
    console.error("User moderation lookup failed:", moderationReadError.message);
    res.status(500).json({ error: "تعذرت قراءة حالة وصول المستخدم." });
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
    res.status(500).json({ error: "تعذر تحديث حالة وصول المستخدم." });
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
    res.status(502).json({ error: "تعذر تحديث حالة الحساب لدى خدمة المصادقة." });
    return;
  }
  res.json({ user_id: userId, is_blocked: req.body.blocked });
}));

app.get(["/", "/index.html"], asyncHandler(async (req, res) => {
  let html = await indexHtml;
  const origin = (process.env.PUBLIC_SITE_URL || `${req.protocol}://${req.get("host")}`).replace(/\/+$/, "");
  const articleId = typeof req.query.article === "string" ? req.query.article : "";
  let title = "Z MEDIA";
  let description = "Z MEDIA — الأخبار والتحليلات كما تحدث.";
  let image = new URL("/og-image.jpg", origin).href;
  let permalink = new URL("/", origin).href;
  let pageType = "website";

  if (articleId && sharingClient) {
    const { data: article, error } = await sharingClient
      .from("wm_news_articles")
      .select("id,title,body,image_path")
      .eq("id", articleId)
      .eq("status", "published")
      .maybeSingle();
    if (error) {
      console.error("Article metadata lookup failed:", error.message);
    } else if (article) {
      title = `${article.title} | Z MEDIA`;
      description = articleDescription(article);
      image = article.image_path
        ? sharingClient.storage.from("wm-media").getPublicUrl(article.image_path).data.publicUrl
        : image;
      permalink = articlePermalink(origin, article.id);
      pageType = "article";
    } else {
      res.status(404);
    }
  }

  html = replaceMeta(html, "property", "og:title", title);
  html = replaceMeta(html, "property", "og:description", description);
  html = replaceMeta(html, "property", "og:type", pageType);
  html = replaceMeta(html, "property", "og:url", permalink);
  html = replaceMeta(html, "property", "og:image", image);
  html = replaceMeta(html, "property", "og:image:alt", title);
  html = replaceMeta(html, "name", "twitter:title", title);
  html = replaceMeta(html, "name", "twitter:description", description);
  html = replaceMeta(html, "name", "twitter:image", image);
  html = html.replace(/(<link rel="canonical" href=")[^"]*(")/, (_match, prefix, suffix) => `${prefix}${escapeAttribute(permalink)}${suffix}`);
  html = html.replace(/(<meta name="wm-public-url" content=")[^"]*(")/, (_match, prefix, suffix) => `${prefix}${escapeAttribute(origin)}${suffix}`);
  res.set("Cache-Control", "public, max-age=60, s-maxage=300, stale-while-revalidate=3600");
  res.type("html").send(html);
}));
app.get("/profile.html", (_req, res) => {
  res.sendFile(path.join(root, "profile.html"));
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
app.get("/og-image.jpg", (_req, res) => {
  res.sendFile(path.join(root, "og-image.jpg"));
});
app.get("/favicon.png", (_req, res) => {
  res.sendFile(path.join(root, "favicon.png"));
});

app.use("/api", (_req, res) => {
  res.status(404).json({ error: "مسار API غير موجود." });
});

app.use((error, _req, res, _next) => {
  console.error("Request failed:", error.message);
  if (res.headersSent) return;
  const status = Number.isInteger(error.status) && error.status >= 400 && error.status < 600
    ? error.status
    : 500;
  res.status(status).json({
    error: status === 400
      ? "البيانات المرسلة غير صالحة."
      : status === 413
        ? "حجم الطلب أكبر من المسموح."
        : "تعذر إكمال الطلب. حاول مجددًا.",
  });
});

app.listen(port, "0.0.0.0", () => {
  console.log(`Z MEDIA listening on port ${port}`);
  if (!supabaseUrl || !publishableKey) {
    console.warn("Supabase is not configured; authenticated API routes will return 503.");
  }
});

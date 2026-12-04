import { createClient } from "https://esm.sh/@supabase/supabase-js@2.109.0";

type Json = Record<string, unknown>;
type Provider = {
  id: string;
  name: string;
  provider: "openai" | "anthropic" | "openai-compatible";
  api_endpoint: string;
  model_id: string;
  key_ciphertext: string | null;
  key_iv: string | null;
  is_enabled: boolean;
};
type Agent = {
  id: string;
  display_name: string;
  avatar_path: string | null;
  biography: string;
  provider_id: string | null;
  is_verified: boolean;
  is_active: boolean;
  allow_comment_replies: boolean;
};

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-scheduler-secret",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: Json, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" },
  });
const required = (name: string) => {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Missing server configuration: ${name}`);
  return value;
};
const supabaseUrl = required("SUPABASE_URL");
const anonKey = required("SUPABASE_ANON_KEY");
const service = createClient(supabaseUrl, required("SUPABASE_SERVICE_ROLE_KEY"), {
  auth: { persistSession: false, autoRefreshToken: false },
});
const nowIso = () => new Date().toISOString();
const cleanText = (value: unknown, max: number) => String(value ?? "").trim().slice(0, max);
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const isUuid = (value: unknown): value is string => typeof value === "string" && uuidPattern.test(value);

function decodeBase64(value: string) {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/");
  const binary = atob(normalized);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

async function encryptionKey() {
  const raw = decodeBase64(required("AI_PROVIDER_ENCRYPTION_KEY"));
  if (raw.byteLength !== 32) throw new Error("AI_PROVIDER_ENCRYPTION_KEY must decode to 32 bytes.");
  return crypto.subtle.importKey("raw", raw, "AES-GCM", false, ["encrypt", "decrypt"]);
}

async function encryptApiKey(value: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    await encryptionKey(),
    new TextEncoder().encode(value),
  );
  return {
    key_iv: btoa(String.fromCharCode(...iv)),
    key_ciphertext: btoa(String.fromCharCode(...new Uint8Array(encrypted))),
  };
}

async function decryptApiKey(provider: Provider) {
  if (!provider.key_ciphertext || !provider.key_iv) throw new Error("This provider has no API key configured.");
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: decodeBase64(provider.key_iv) },
    await encryptionKey(),
    decodeBase64(provider.key_ciphertext),
  );
  return new TextDecoder().decode(plain);
}

function assertSafeHttpsUrl(value: unknown) {
  let url: URL;
  try {
    url = new URL(String(value));
  } catch {
    throw new Error("Enter a valid HTTPS URL.");
  }
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  const ipV4 = host.split(".").map(Number);
  const privateV4 = ipV4.length === 4 && ipV4.every((part) => Number.isInteger(part) && part >= 0 && part <= 255) &&
    (ipV4[0] === 10 || ipV4[0] === 127 || ipV4[0] === 0 ||
      (ipV4[0] === 169 && ipV4[1] === 254) ||
      (ipV4[0] === 172 && ipV4[1] >= 16 && ipV4[1] <= 31) ||
      (ipV4[0] === 192 && ipV4[1] === 168));
  if (
    url.protocol !== "https:" || url.username || url.password ||
    host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local") ||
    host === "::1" || host.startsWith("fc") || host.startsWith("fd") || host.startsWith("fe80:") ||
    host.startsWith("::ffff:") || host === "metadata.google.internal" ||
    [...url.searchParams.keys()].some((key) => /api[-_]?key|token|secret|password|auth/i.test(key)) ||
    privateV4 || (url.port && !["443", "8443"].includes(url.port))
  ) {
    throw new Error("Only public HTTPS endpoints are allowed.");
  }
  return url;
}

async function requireAdmin(request: Request) {
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) throw new Error("Sign in with an administrator account.");
  const { data: userData, error: userError } = await service.auth.getUser(token);
  if (userError || !userData.user) throw new Error("Your session is invalid or expired.");
  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: isAdmin, error: adminError } = await userClient.rpc("wm_is_admin");
  if (adminError) throw new Error(`Could not verify administrator rights: ${adminError.message}`);
  if (!isAdmin) throw new Error("Administrator access is required.");
  return { user: userData.user, userClient };
}

async function audit(actorId: string | null, action: string, entityType = "", entityId: string | null = null, details: Json = {}) {
  const { error } = await service.from("wm_ai_audit_log").insert({
    actor_id: actorId,
    action,
    entity_type: entityType,
    entity_id: entityId,
    details,
  });
  if (error) console.error("AI audit write failed:", error.message);
}

function providerPublic(provider: Provider) {
  return {
    id: provider.id,
    name: provider.name,
    provider: provider.provider,
    api_endpoint: provider.api_endpoint,
    model_id: provider.model_id,
    has_api_key: Boolean(provider.key_ciphertext),
    is_enabled: provider.is_enabled,
    created_at: (provider as Provider & { created_at?: string }).created_at,
  };
}

async function getProvider(id: string) {
  const { data, error } = await service.from("wm_ai_providers").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data || !data.is_enabled) throw new Error("The selected AI provider is unavailable or disabled.");
  return data as Provider;
}

async function getAgent(id: string) {
  const { data, error } = await service.from("wm_ai_agents").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data || !data.is_active) throw new Error("The selected AI account is unavailable or disabled.");
  return data as Agent;
}

async function providerCompletion(provider: Provider, prompt: string, system: string, maxTokens = 1800) {
  const apiKey = await decryptApiKey(provider);
  const endpoint = assertSafeHttpsUrl(provider.api_endpoint);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 25000);
  try {
    let response: Response;
    if (provider.provider === "anthropic") {
      if (!endpoint.pathname.endsWith("/messages")) {
        const base = endpoint.pathname.replace(/\/$/, "");
        endpoint.pathname = `${base.endsWith("/v1") ? base : `${base}/v1`}/messages`;
      }
      response = await fetch(endpoint, {
        method: "POST",
        signal: controller.signal,
        redirect: "error",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify({
          model: provider.model_id,
          max_tokens: maxTokens,
          system,
          messages: [{ role: "user", content: prompt }],
        }),
      });
    } else {
      if (!endpoint.pathname.endsWith("/chat/completions")) {
        const base = endpoint.pathname.replace(/\/$/, "");
        endpoint.pathname = `${base}${base.endsWith("/v1") ? "" : "/v1"}/chat/completions`;
      }
      response = await fetch(endpoint, {
        method: "POST",
        signal: controller.signal,
        redirect: "error",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({
          model: provider.model_id,
          temperature: 0.3,
          max_tokens: maxTokens,
          messages: [{ role: "system", content: system }, { role: "user", content: prompt }],
        }),
      });
    }
    const text = (await response.text()).slice(0, 100000);
    if (!response.ok) throw new Error(`AI provider returned HTTP ${response.status}.`);
    let payload: Json;
    try {
      payload = JSON.parse(text);
    } catch {
      throw new Error("AI provider returned invalid JSON.");
    }
    const content = provider.provider === "anthropic"
      ? (payload.content as Array<{ text?: string }> | undefined)?.map((item) => item.text ?? "").join("\n")
      : ((payload.choices as Array<{ message?: { content?: string } }> | undefined)?.[0]?.message?.content ?? "");
    if (!content) throw new Error("AI provider returned an empty response.");
    return String(content);
  } finally {
    clearTimeout(timer);
  }
}

function parseModelJson(content: string): Json {
  const start = content.indexOf("{");
  const end = content.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("AI response did not contain the required JSON object.");
  try {
    return JSON.parse(content.slice(start, end + 1)) as Json;
  } catch {
    throw new Error("AI response contained malformed JSON.");
  }
}

async function postContentHash(title: string, body: string) {
  const normalized = `${title}\n${body}`.normalize("NFKC").toLocaleLowerCase().replace(/\s+/g, " ").trim();
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(normalized));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

function decodeXml(value: string) {
  return value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, " ").trim();
}

function tagValue(xml: string, name: string) {
  const match = xml.match(new RegExp(`<${name}\\b[^>]*>([\\s\\S]*?)<\\/${name}>`, "i"));
  return match ? decodeXml(match[1]) : "";
}

function parseFeed(xml: string, name: string, feedUrl: string) {
  const entries = xml.match(/<(item|entry)\b[\s\S]*?<\/\1>/gi) ?? [];
  return entries.map((entry) => {
    const title = tagValue(entry, "title");
    const linkTag = entry.match(/<link\b[^>]*(?:href=["']([^"']+)["'])?[^>]*\/?>/i);
    const link = tagValue(entry, "link") || linkTag?.[1] || "";
    const published = tagValue(entry, "pubDate") || tagValue(entry, "published") || tagValue(entry, "updated");
    const description = tagValue(entry, "description") || tagValue(entry, "summary");
    const date = published ? Date.parse(published) : NaN;
    return {
      name,
      title: title.slice(0, 300),
      url: link,
      publishedAt: Number.isFinite(date) ? new Date(date).toISOString() : null,
      summary: description.slice(0, 1200),
      feedUrl,
    };
  }).filter((item) => item.title && item.url && item.publishedAt);
}

async function collectSources(topicSlug: string | null, topic: string) {
  const { data: feeds, error } = await service.from("wm_ai_source_feeds")
    .select("id,name,feed_url,topic_slug").eq("is_enabled", true);
  if (error) throw new Error(error.message);
  const matching = (feeds ?? []).filter((feed) => !feed.topic_slug || feed.topic_slug === topicSlug);
  if (!matching.length) throw new Error("No trusted RSS source is configured for this topic. Add a verified feed in AI Publisher settings.");
  const now = Date.now();
  const results = await Promise.all(matching.slice(0, 8).map(async (feed) => {
    const url = assertSafeHttpsUrl(feed.feed_url);
    const response = await fetch(url, {
      signal: AbortSignal.timeout(12000),
      redirect: "error",
      headers: { Accept: "application/rss+xml, application/atom+xml, application/xml, text/xml" },
    });
    if (!response.ok) throw new Error(`Feed ${feed.name} returned HTTP ${response.status}.`);
    const xml = (await response.text()).slice(0, 1500000);
    return parseFeed(xml, feed.name, feed.feed_url);
  }));
  const unique = new Map<string, ReturnType<typeof parseFeed>[number]>();
  for (const item of results.flat()) {
    const time = Date.parse(item.publishedAt ?? "");
    if (time < now - 7 * 86400000 || time > now + 30 * 60000) continue;
    const url = assertSafeHttpsUrl(item.url).href;
    unique.set(url, { ...item, url });
  }
  const sources = [...unique.values()].slice(0, 12);
  if (!sources.length) throw new Error(`No current, dated sources are available for "${topic}".`);
  return sources;
}

function shouldRequireReview(settings: Json, topic: { is_sensitive?: boolean; slug?: string } | null, topicText = "") {
  const slug = String(topic?.slug ?? "").toLowerCase();
  const text = `${slug} ${topicText}`.toLowerCase();
  return Boolean(settings.require_review || topic?.is_sensitive ||
    ["politics", "health"].includes(slug) ||
    /politic|health|سياس|صحة|عاجل|طارئ|breaking|urgent|emergency/i.test(text));
}

async function addGenerationLog(data: Json) {
  const { error } = await service.from("wm_ai_generation_logs").insert(data);
  if (error) console.error("AI generation log write failed:", error.message);
}

async function generatePost(postId: string) {
  const started = Date.now();
  const { data: post, error: postError } = await service.from("wm_ai_scheduled_posts").select("*").eq("id", postId).single();
  if (postError) throw new Error(postError.message);
  const agent = await getAgent(post.agent_id);
  if (!agent.provider_id) throw new Error("Link an enabled AI provider to this AI account first.");
  const provider = await getProvider(agent.provider_id);
  const { data: topicRow } = post.topic_slug
    ? await service.from("wm_ai_topics").select("slug,name_ar,name_en,is_sensitive").eq("slug", post.topic_slug).maybeSingle()
    : { data: null };
  const sources = await collectSources(post.topic_slug, post.topic);
  const { data: settings, error: settingsError } = await service.from("wm_ai_publishing_settings").select("*").eq("id", 1).single();
  if (settingsError) throw new Error(settingsError.message);
  const language = settings.language === "en" ? "English" : "Arabic";
  const sourceBrief = sources.map((source, index) =>
    `[${index}] ${source.name} | ${source.title} | ${source.publishedAt} | ${source.url}\n${source.summary}`
  ).join("\n\n");
  const system = `You are a careful newsroom editor. Use only the supplied sources. Do not invent facts, quotations, dates, or figures. If sources conflict or do not support the topic, return an error field instead of a claim. Write original concise ${language} news in ${cleanText(settings.writing_style, 160)} style. Keep the body at or below ${settings.max_length} characters. Return only JSON with keys title, body, source_indexes (array of source indexes), error (string or empty). Do not reproduce source text verbatim.`;
  const prompt = `Current date: ${new Date().toISOString()}\nTopic: ${post.topic}\n\nSources:\n${sourceBrief}`;
  const generationLog = {
    scheduled_post_id: postId,
    provider_id: provider.id,
    agent_id: agent.id,
    task_type: "generate_post",
    status: "started",
    input_summary: `topic=${post.topic}; source_count=${sources.length}`,
  };
  try {
    const content = parseModelJson(await providerCompletion(provider, prompt, system));
    if (content.error) throw new Error(cleanText(content.error, 500));
    const title = cleanText(content.title, 240);
    const body = cleanText(content.body, Number(settings.max_length) || 1200);
    if (!title || !body) throw new Error("The AI did not return a usable headline and article body.");
    const contentHash = await postContentHash(title, body);
    const { data: duplicate, error: duplicateError } = await service.from("wm_ai_scheduled_posts")
      .select("id").eq("content_hash", contentHash).neq("id", postId).maybeSingle();
    if (duplicateError) throw new Error(duplicateError.message);
    if (duplicate) throw new Error("This article duplicates a previously generated AI post.");
    const sourceIndexes = Array.isArray(content.source_indexes)
      ? [...new Set(content.source_indexes.map(Number).filter((index) => Number.isInteger(index) && index >= 0 && index < sources.length))]
      : [];
    if (!sourceIndexes.length) throw new Error("The AI did not cite any of the supplied sources.");
    const selectedSources = sourceIndexes.map((index) => sources[index]);
    const sourceText = selectedSources.map((source) => `${source.name}: ${source.url}`).join(" | ").slice(0, 240);
    const urgentClaim = /\b(breaking|urgent|emergency)\b|عاجل|طارئ/i.test(`${title}\n${body}`);
    const requiresReview = Boolean(post.requires_review || shouldRequireReview(settings, topicRow, post.topic) || urgentClaim);
    const scheduledAt = post.publish_at ? new Date(post.publish_at) : null;
    const status = requiresReview ? "review" : scheduledAt && scheduledAt.getTime() > Date.now() ? "scheduled" : "publishing";
    const { error: updateError } = await service.from("wm_ai_scheduled_posts").update({
      title,
      body,
      source: sourceText,
      content_hash: contentHash,
      status,
      requires_review: requiresReview,
      generated_at: nowIso(),
      attempt_count: Number(post.attempt_count ?? 0),
      last_error: null,
      next_attempt_at: null,
    }).eq("id", postId);
    if (updateError) throw new Error(updateError.message);
    const sourceRows = selectedSources.map((source) => ({
      scheduled_post_id: postId,
      source_name: source.name,
      source_title: source.title,
      source_url: source.url,
      source_published_at: source.publishedAt,
    }));
    const { error: sourcesError } = await service.from("wm_ai_post_sources").upsert(sourceRows, { onConflict: "scheduled_post_id,source_url" });
    if (sourcesError) throw new Error(sourcesError.message);
    await addGenerationLog({
      ...generationLog,
      status: "succeeded",
      output_summary: `title=${title}; cited_sources=${selectedSources.length}; status=${status}`,
      duration_ms: Date.now() - started,
    });
    if (status === "publishing") await publishPost(postId);
    return { id: postId, status: status === "publishing" ? "published" : status, title };
  } catch (error) {
    await addGenerationLog({
      ...generationLog,
      status: "failed",
      error_message: error instanceof Error ? error.message.slice(0, 1000) : "Generation failed.",
      duration_ms: Date.now() - started,
    });
    throw error;
  }
}

async function publishPost(postId: string) {
  const { data: post, error } = await service.from("wm_ai_scheduled_posts").select("*").eq("id", postId).single();
  if (error) throw new Error(error.message);
  if (post.status === "published" && post.article_id) return post.article_id;
  if (post.requires_review || !post.title || !post.body) throw new Error("This post needs editorial approval before publication.");
  if (post.publish_at && new Date(post.publish_at).getTime() > Date.now()) {
    const { error: scheduleError } = await service.from("wm_ai_scheduled_posts").update({ status: "scheduled" }).eq("id", postId);
    if (scheduleError) throw new Error(scheduleError.message);
    return null;
  }
  const agent = await getAgent(post.agent_id);
  const { data: categories, error: categoryError } = await service.from("wm_categories").select("id,name_ar,name_en").order("position").limit(50);
  if (categoryError) throw new Error(categoryError.message);
  const topic = String(post.topic ?? "").toLocaleLowerCase();
  const categoryHints: Record<string, string[]> = {
    sports: ["sport", "رياض", "football", "كرة"],
    economy: ["econom", "اقتصاد"],
    technology: ["tech", "تقن"],
    "artificial-intelligence": ["tech", "تقن"],
    "world-news": ["world", "عالمي"],
    "local-news": ["local", "محلي"],
    politics: ["world", "عالمي", "local", "محلي"],
  };
  const hints = categoryHints[post.topic_slug] ?? [topic];
  const category = categories?.find((row) =>
    hints.some((hint) => `${row.name_ar} ${row.name_en}`.toLocaleLowerCase().includes(hint))
  ) ?? categories?.[0];
  if (!category) throw new Error("Create at least one news category before publishing AI posts.");
  const article = {
    title: post.title,
    body: post.body,
    category_id: category.id,
    author_id: null,
    author_name: agent.display_name,
    source: post.source,
    image_path: null,
    extra_images: [],
    video_paths: [],
    is_breaking: false,
    status: "published",
    published_at: nowIso(),
    ai_agent_id: agent.id,
    ai_scheduled_post_id: post.id,
  };
  const { data: inserted, error: insertError } = await service.from("wm_news_articles").insert(article).select("id").single();
  let articleId = inserted?.id as string | undefined;
  if (insertError) {
    if (insertError.code !== "23505") throw new Error(insertError.message);
    const { data: prior, error: priorError } = await service.from("wm_news_articles")
      .select("id").eq("ai_scheduled_post_id", post.id).maybeSingle();
    if (priorError || !prior) throw new Error(priorError?.message ?? "Could not verify the already-published article.");
    articleId = prior.id;
  }
  const { error: updateError } = await service.from("wm_ai_scheduled_posts").update({
    status: "published",
    article_id: articleId,
    completed_at: nowIso(),
    last_error: null,
    next_attempt_at: null,
  }).eq("id", post.id);
  if (updateError) throw new Error(updateError.message);
  await addGenerationLog({
    scheduled_post_id: post.id,
    provider_id: post.provider_id,
    agent_id: agent.id,
    task_type: "publish_post",
    status: "succeeded",
    output_summary: `article_id=${articleId}`,
  });
  return articleId;
}

async function createPostTask(actorId: string, input: Json, forceReview = false, deferGeneration = false) {
  const topic = cleanText(input.topic, 120);
  if (!topic) throw new Error("Enter a topic for the post.");
  const agentId = isUuid(input.agent_id) ? input.agent_id : "";
  const agent = await getAgent(agentId);
  if (!agent.provider_id) throw new Error("Link an AI provider to the selected account first.");
  const slug = cleanText(input.topic_slug, 80) || null;
  const { data: topicRow } = slug
    ? await service.from("wm_ai_topics").select("slug,is_sensitive").eq("slug", slug).maybeSingle()
    : { data: null };
  const { data: settings, error: settingsError } = await service.from("wm_ai_publishing_settings").select("*").eq("id", 1).single();
  if (settingsError) throw new Error(settingsError.message);
  const publishAt = input.publish_at ? new Date(String(input.publish_at)) : null;
  if (publishAt && !Number.isFinite(publishAt.getTime())) throw new Error("Enter a valid publication date.");
  const requiresReview = forceReview || shouldRequireReview(settings, topicRow, topic);
  const id = crypto.randomUUID();
  const { error } = await service.from("wm_ai_scheduled_posts").insert({
    id,
    created_by: actorId,
    agent_id: agent.id,
    provider_id: agent.provider_id,
    topic_slug: slug,
    topic,
    status: "queued",
    publish_at: publishAt?.toISOString() ?? null,
    requires_review: requiresReview,
    idempotency_key: `manual:${id}`,
  });
  if (error) throw new Error(error.message);
  await audit(actorId, "ai_post_generation_requested", "scheduled_post", id, { topic, requires_review: requiresReview });
  if (deferGeneration) return { id, status: "queued", topic };
  return generatePost(id);
}

async function upsertProvider(actorId: string, input: Json) {
  const id = isUuid(input.id) ? input.id : null;
  const name = cleanText(input.name, 80);
  const provider = cleanText(input.provider, 30);
  const endpoint = assertSafeHttpsUrl(input.api_endpoint).href;
  const modelId = cleanText(input.model_id, 160);
  if (!name || !modelId || !["openai", "anthropic", "openai-compatible"].includes(provider)) {
    throw new Error("Provider name, supported provider type, and model ID are required.");
  }
  const payload: Json = {
    name,
    provider,
    api_endpoint: endpoint,
    model_id: modelId,
    is_enabled: input.is_enabled !== false,
    updated_at: nowIso(),
  };
  const apiKey = cleanText(input.api_key, 4096);
  if (apiKey) Object.assign(payload, await encryptApiKey(apiKey));
  if (!id && !apiKey) throw new Error("An API key is required when adding a provider.");
  const query = id
    ? service.from("wm_ai_providers").update(payload).eq("id", id).select("*").single()
    : service.from("wm_ai_providers").insert(payload).select("*").single();
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  await audit(actorId, id ? "ai_provider_updated" : "ai_provider_created", "provider", data.id);
  return providerPublic(data as Provider);
}

async function saveAgent(actorId: string, input: Json) {
  const id = isUuid(input.id) ? input.id : null;
  const displayName = cleanText(input.display_name, 80);
  const biography = cleanText(input.biography, 500);
  const providerId = isUuid(input.provider_id) ? input.provider_id : null;
  if (!displayName) throw new Error("AI account name is required.");
  if (providerId) await getProvider(providerId);
  const payload = {
    display_name: displayName,
    biography,
    avatar_path: cleanText(input.avatar_path, 500) || null,
    provider_id: providerId,
    is_verified: input.is_verified !== false,
    is_active: input.is_active !== false,
    allow_comment_replies: input.allow_comment_replies === true,
    updated_at: nowIso(),
  };
  const query = id
    ? service.from("wm_ai_agents").update(payload).eq("id", id).select("*").single()
    : service.from("wm_ai_agents").insert(payload).select("*").single();
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  await audit(actorId, id ? "ai_agent_updated" : "ai_agent_created", "agent", data.id, { display_name: displayName });
  return data;
}

function validTime(value: unknown) {
  const time = String(value ?? "");
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(time);
}

async function saveSettings(actorId: string, input: Json) {
  const days = Array.isArray(input.days_of_week) ? input.days_of_week.map(Number) : [1, 2, 3, 4, 5, 6, 7];
  const times = Array.isArray(input.publish_times) ? input.publish_times.map(String) : ["09:00"];
  const topics = Array.isArray(input.enabled_topic_slugs)
    ? input.enabled_topic_slugs.map((item) => cleanText(item, 80)).filter(Boolean)
    : [];
  const validDays = days.length > 0 && days.every((day) => Number.isInteger(day) && day >= 1 && day <= 7);
  if (!validDays || !times.length || times.length > 20 || !times.every(validTime)) throw new Error("Choose valid publishing days and times.");
  if (topics.length > 30) throw new Error("Choose no more than 30 topics.");
  const topicRows = topics.length
    ? await service.from("wm_ai_topics").select("slug").in("slug", topics).eq("is_enabled", true)
    : { data: [] as { slug: string }[], error: null };
  if (topicRows.error) throw new Error(topicRows.error.message);
  if ((topicRows.data ?? []).length !== topics.length) throw new Error("A selected topic is missing or disabled.");
  const agentId = isUuid(input.agent_id) ? input.agent_id : null;
  if (agentId) await getAgent(agentId);
  const timezone = cleanText(input.timezone, 80) || "UTC";
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: timezone });
  } catch {
    throw new Error("Choose a valid IANA time zone.");
  }
  const settings = {
    id: 1,
    auto_enabled: input.auto_enabled === true,
    daily_limit: Math.max(1, Math.min(30, Number(input.daily_limit) || 1)),
    timezone,
    days_of_week: [...new Set(days)].sort(),
    publish_times: [...new Set(times)].sort(),
    enabled_topic_slugs: [...new Set(topics)],
    language: input.language === "en" ? "en" : "ar",
    writing_style: cleanText(input.writing_style, 160) || "professional news",
    max_length: Math.max(100, Math.min(5000, Number(input.max_length) || 1200)),
    agent_id: agentId,
    require_review: input.require_review !== false,
    allow_ai_replies: input.allow_ai_replies === true,
    updated_by: actorId,
    updated_at: nowIso(),
  };
  const { data, error } = await service.from("wm_ai_publishing_settings").upsert(settings).select("*").single();
  if (error) throw new Error(error.message);
  await audit(actorId, "ai_publishing_settings_updated", "settings", null, {
    auto_enabled: settings.auto_enabled,
    daily_limit: settings.daily_limit,
    require_review: settings.require_review,
  });
  return data;
}

async function saveFeeds(actorId: string, feedsInput: unknown) {
  if (!Array.isArray(feedsInput) || feedsInput.length > 40) throw new Error("Provide no more than 40 source feeds.");
  const feeds = feedsInput.map((item) => {
    const row = item as Json;
    const name = cleanText(row.name, 120);
    const feedUrl = assertSafeHttpsUrl(row.feed_url).href;
    const topicSlug = cleanText(row.topic_slug, 80) || null;
    if (!name) throw new Error("Every source feed needs a name.");
    return { name, feed_url: feedUrl, topic_slug: topicSlug, is_enabled: row.is_enabled !== false };
  });
  if (feeds.length) {
    const { error } = await service.from("wm_ai_source_feeds").upsert(feeds, { onConflict: "feed_url" });
    if (error) throw new Error(error.message);
  }
  await audit(actorId, "ai_source_feeds_updated", "source_feed", null, { count: feeds.length });
  return feeds.length;
}

async function saveTopics(actorId: string, input: unknown) {
  if (!Array.isArray(input) || input.length > 30) throw new Error("Provide no more than 30 AI topics.");
  const rows = input.map((item) => {
    const topic = item as Json;
    const slug = cleanText(topic.slug, 80).toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "");
    const nameAr = cleanText(topic.name_ar, 100);
    const nameEn = cleanText(topic.name_en, 100);
    if (!slug || !nameAr || !nameEn) throw new Error("Each topic needs a short English slug and Arabic/English names.");
    return { slug, name_ar: nameAr, name_en: nameEn, is_sensitive: topic.is_sensitive === true, is_enabled: topic.is_enabled !== false };
  });
  if (rows.length) {
    const { error } = await service.from("wm_ai_topics").upsert(rows, { onConflict: "slug" });
    if (error) throw new Error(error.message);
  }
  await audit(actorId, "ai_topics_updated", "topic", null, { count: rows.length });
  return rows;
}

async function testProvider(input: Json) {
  let provider: Provider;
  let apiKey: string;
  if (isUuid(input.id)) {
    provider = await getProvider(input.id);
    apiKey = await decryptApiKey(provider);
  } else {
    const endpoint = assertSafeHttpsUrl(input.api_endpoint).href;
    const providerType = cleanText(input.provider, 30);
    if (!["openai", "anthropic", "openai-compatible"].includes(providerType)) throw new Error("Choose a supported provider.");
    apiKey = cleanText(input.api_key, 4096);
    if (!apiKey) throw new Error("Enter an API key to test this provider.");
    provider = {
      id: "",
      name: cleanText(input.name, 80) || "Unsaved provider",
      provider: providerType as Provider["provider"],
      api_endpoint: endpoint,
      model_id: cleanText(input.model_id, 160),
      key_ciphertext: "",
      key_iv: "",
      is_enabled: true,
    };
    if (!provider.model_id) throw new Error("Enter a model ID to test this provider.");
    const encrypted = await encryptApiKey(apiKey);
    provider.key_ciphertext = encrypted.key_ciphertext;
    provider.key_iv = encrypted.key_iv;
  }
  const response = await providerCompletion(provider, "Return a JSON object with {\"ok\":true}.", "Respond only with a small JSON object.", 100);
  parseModelJson(response);
  return { ok: true, model_id: provider.model_id };
}

async function saveFeedList(actorId: string, input: Json) {
  const topics = await saveTopics(actorId, input.topics);
  const settings = await saveSettings(actorId, input.settings as Json);
  const feeds = await saveFeeds(actorId, input.feeds);
  return { settings, topics, feed_count: feeds };
}

async function dashboard() {
  const [providers, agents, settings, topics, feeds, posts, logs, auditRows, scheduler] = await Promise.all([
    service.from("wm_ai_providers").select("*").order("created_at", { ascending: false }),
    service.from("wm_ai_agents").select("*").order("created_at", { ascending: false }),
    service.from("wm_ai_publishing_settings").select("*").eq("id", 1).single(),
    service.from("wm_ai_topics").select("*").order("name_ar"),
    service.from("wm_ai_source_feeds").select("*").order("created_at", { ascending: false }),
    service.from("wm_ai_scheduled_posts").select("id,agent_id,provider_id,topic_slug,topic,title,body,source,status,publish_at,requires_review,attempt_count,last_error,article_id,created_at,generated_at,completed_at").order("created_at", { ascending: false }).limit(80),
    service.from("wm_ai_generation_logs").select("id,scheduled_post_id,agent_id,task_type,status,input_summary,output_summary,error_message,duration_ms,created_at").order("created_at", { ascending: false }).limit(50),
    service.from("wm_ai_audit_log").select("id,actor_id,action,entity_type,details,created_at").order("created_at", { ascending: false }).limit(30),
    service.from("wm_ai_scheduler_runs").select("id,status,details,error_message,started_at,completed_at").order("started_at", { ascending: false }).limit(1).maybeSingle(),
  ]);
  for (const result of [providers, agents, settings, topics, feeds, posts, logs, auditRows, scheduler]) {
    if (result.error) throw new Error(result.error.message);
  }
  return {
    providers: (providers.data ?? []).map((provider) => providerPublic(provider as Provider)),
    agents: agents.data ?? [],
    settings: settings.data,
    topics: topics.data ?? [],
    feeds: feeds.data ?? [],
    posts: posts.data ?? [],
    logs: logs.data ?? [],
    audit: auditRows.data ?? [],
    scheduler: scheduler.data,
  };
}

async function planChat(actorId: string, command: string) {
  const { data: settings, error } = await service.from("wm_ai_publishing_settings").select("*").eq("id", 1).single();
  if (error) throw new Error(error.message);
  if (!settings.agent_id) throw new Error("Choose an AI account in the AI Publisher settings before using chat commands.");
  const agent = await getAgent(settings.agent_id);
  if (!agent.provider_id) throw new Error("Link an AI provider to the selected account before using chat commands.");
  const provider = await getProvider(agent.provider_id);
  const { data: currentPosts, error: postsError } = await service.from("wm_ai_scheduled_posts")
    .select("id,status,topic,title,publish_at").in("status", ["queued", "review", "scheduled", "failed"])
    .order("created_at", { ascending: false }).limit(20);
  if (postsError) throw new Error(postsError.message);
  const system = `You translate administrator requests into a safe JSON command plan. Output only JSON. Allowed action types: list_scheduled, set_auto, update_schedule, generate_post, cancel_post. Never invent post IDs; use an exact ID from the supplied pending-post list or an empty id. Use these exact keys: action_type, summary, enabled, topic, topic_slug, count, times, days_of_week, language, writing_style, daily_limit, publish_at, post_id, mode. Every state-changing action requires confirmation. Do not perform or claim execution.`;
  const response = parseModelJson(await providerCompletion(
    provider,
    `Current pending AI posts (use only an exact ID from this list for cancel_post):\n${JSON.stringify(currentPosts ?? [])}\n\nAdministrator command:\n${command}`,
    system,
    700,
  ));
  const actionType = cleanText(response.action_type, 40);
  const allowed = ["list_scheduled", "set_auto", "update_schedule", "generate_post", "cancel_post"];
  if (!allowed.includes(actionType)) throw new Error("The AI assistant could not map that request to an allowed operation.");
  const action: Json = { type: actionType };
  if (actionType === "list_scheduled") {
    const { data, error: listError } = await service.from("wm_ai_scheduled_posts")
      .select("id,topic,title,status,publish_at,created_at").in("status", ["queued", "review", "scheduled", "failed"]).order("created_at", { ascending: false }).limit(15);
    if (listError) throw new Error(listError.message);
    await audit(actorId, "ai_chat_list_scheduled", "scheduled_post", null, { count: data?.length ?? 0 });
    return { summary: cleanText(response.summary, 500) || "Scheduled posts", needs_confirmation: false, result: data ?? [] };
  }
  if (actionType === "set_auto") action.enabled = response.enabled === true;
  if (actionType === "update_schedule") {
    action.times = Array.isArray(response.times) ? response.times.map(String).filter(validTime).slice(0, 20) : [];
    action.days_of_week = Array.isArray(response.days_of_week) ? response.days_of_week.map(Number).filter((day) => Number.isInteger(day) && day >= 1 && day <= 7).slice(0, 7) : [];
    action.topic = cleanText(response.topic, 120);
    action.topic_slug = cleanText(response.topic_slug, 80);
    action.language = response.language === "en" ? "en" : "ar";
    action.writing_style = cleanText(response.writing_style, 160);
    action.daily_limit = Math.max(1, Math.min(30, Number(response.daily_limit) || settings.daily_limit));
    if (typeof response.enabled === "boolean") action.auto_enabled = response.enabled;
  }
  if (actionType === "generate_post") {
    action.topic = cleanText(response.topic, 120);
    action.topic_slug = cleanText(response.topic_slug, 80);
    action.publish_at = response.publish_at ? cleanText(response.publish_at, 40) : null;
    action.mode = ["review", "schedule", "publish"].includes(String(response.mode)) ? response.mode : "review";
    action.count = Math.max(1, Math.min(10, Number(response.count) || 1));
    if (!action.topic) throw new Error("The AI assistant needs a clear topic before it can create a post.");
  }
  if (actionType === "cancel_post") {
    if (!isUuid(response.post_id)) throw new Error("The AI assistant did not identify a valid scheduled post.");
    action.post_id = response.post_id;
  }
  const { data: saved, error: saveError } = await service.from("wm_ai_admin_commands").insert({
    actor_id: actorId,
    command_text: command,
    action,
    status: "pending_confirmation",
  }).select("id,expires_at").single();
  if (saveError) throw new Error(saveError.message);
  await audit(actorId, "ai_chat_plan_created", "admin_command", saved.id, { action_type: actionType });
  return {
    command_id: saved.id,
    expires_at: saved.expires_at,
    summary: cleanText(response.summary, 500) || "Review this action before confirming.",
    needs_confirmation: true,
  };
}

async function confirmChat(actorId: string, commandId: string) {
  const { data: command, error } = await service.from("wm_ai_admin_commands").select("*").eq("id", commandId).eq("actor_id", actorId).single();
  if (error) throw new Error(error.message);
  if (command.status !== "pending_confirmation" || new Date(command.expires_at).getTime() <= Date.now()) {
    if (command.status === "pending_confirmation") {
      await service.from("wm_ai_admin_commands").update({ status: "expired" }).eq("id", command.id);
    }
    throw new Error("This confirmation has expired or was already used. Submit the command again.");
  }
  const action = command.action as Json;
  let result: Json;
  if (action.type === "set_auto") {
    const { data, error: updateError } = await service.from("wm_ai_publishing_settings")
      .update({ auto_enabled: action.enabled, updated_by: actorId, updated_at: nowIso() }).eq("id", 1).select("auto_enabled").single();
    if (updateError) throw new Error(updateError.message);
    result = { auto_enabled: data.auto_enabled };
  } else if (action.type === "update_schedule") {
    const { data: current, error: settingsError } = await service.from("wm_ai_publishing_settings").select("*").eq("id", 1).single();
    if (settingsError) throw new Error(settingsError.message);
    const topics = action.topic_slug ? [action.topic_slug] : current.enabled_topic_slugs;
    const settings = await saveSettings(actorId, {
      ...current,
      enabled_topic_slugs: topics,
      publish_times: Array.isArray(action.times) && action.times.length ? action.times : current.publish_times,
      days_of_week: Array.isArray(action.days_of_week) && action.days_of_week.length ? action.days_of_week : current.days_of_week,
      language: action.language,
      writing_style: action.writing_style || current.writing_style,
      daily_limit: action.daily_limit,
      auto_enabled: typeof action.auto_enabled === "boolean" ? action.auto_enabled : current.auto_enabled,
    });
    result = { settings };
  } else if (action.type === "generate_post") {
    const { data: settings, error: settingsError } = await service.from("wm_ai_publishing_settings").select("*").eq("id", 1).single();
    if (settingsError) throw new Error(settingsError.message);
    const count = Math.max(1, Math.min(10, Number(action.count) || 1));
    const queued = [];
    for (let index = 0; index < count; index++) {
      queued.push(await createPostTask(actorId, {
        topic: action.topic,
        topic_slug: action.topic_slug,
        agent_id: settings.agent_id,
        publish_at: action.mode === "schedule" ? action.publish_at : null,
      }, action.mode !== "publish" || count > 1, count > 1));
    }
    result = count > 1 ? { queued_posts: queued } : { post: queued[0] };
  } else if (action.type === "cancel_post") {
    const { data: post, error: postError } = await service.from("wm_ai_scheduled_posts")
      .select("id,status").eq("id", action.post_id).single();
    if (postError) throw new Error(postError.message);
    if (post.status === "published") throw new Error("Published posts cannot be cancelled; edit or remove the article from the Articles tab.");
    const { error: cancelError } = await service.from("wm_ai_scheduled_posts")
      .update({ status: "cancelled", last_error: null }).eq("id", action.post_id);
    if (cancelError) throw new Error(cancelError.message);
    result = { cancelled: action.post_id };
  } else {
    throw new Error("This command type cannot be confirmed.");
  }
  const { error: finishError } = await service.from("wm_ai_admin_commands").update({
    status: "completed",
    result,
    completed_at: nowIso(),
  }).eq("id", command.id).eq("status", "pending_confirmation");
  if (finishError) throw new Error(finishError.message);
  await audit(actorId, "ai_chat_command_confirmed", "admin_command", command.id, { type: action.type });
  return result;
}

async function replyToComment(actorId: string, input: Json) {
  if (!isUuid(input.comment_id) || !isUuid(input.agent_id)) throw new Error("Choose a valid comment and AI account.");
  const { data: settings, error: settingsError } = await service.from("wm_ai_publishing_settings").select("allow_ai_replies").eq("id", 1).single();
  if (settingsError) throw new Error(settingsError.message);
  if (!settings.allow_ai_replies) throw new Error("AI replies are disabled in AI Publisher settings.");
  const agent = await getAgent(input.agent_id);
  if (!agent.allow_comment_replies || !agent.provider_id) throw new Error("This AI account is not permitted to reply to comments.");
  const { data: comment, error: commentError } = await service.from("wm_news_comments")
    .select("id,article_id,parent_id,content").eq("id", input.comment_id).single();
  if (commentError) throw new Error(commentError.message);
  const { data: article, error: articleError } = await service.from("wm_news_articles")
    .select("title,status").eq("id", comment.article_id).single();
  if (articleError) throw new Error(articleError.message);
  const provider = await getProvider(agent.provider_id);
  const response = parseModelJson(await providerCompletion(
    provider,
    `Article: ${article.title}\nComment to reply to: ${comment.content}`,
    "Write one brief, respectful Arabic or English reply that addresses only the comment. Do not invent facts or make unsupported claims. Return JSON with a single string key: reply.",
    400,
  ));
  const content = cleanText(response.reply, 300);
  if (!content) throw new Error("The AI did not return a usable reply.");
  const { data: saved, error: saveError } = await service.from("wm_ai_comment_replies")
    .insert({ comment_id: comment.id, agent_id: agent.id, content }).select("id").single();
  if (saveError) throw new Error(saveError.message);
  await audit(actorId, "ai_comment_reply_created", "comment_reply", saved.id, { comment_id: comment.id, article_id: comment.article_id });
  return { id: saved.id, content, status: article.status };
}

function localClock(date: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  const weekday = ({ Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 } as Record<string, number>)[get("weekday")];
  return {
    date: `${get("year")}-${get("month")}-${get("day")}`,
    weekday,
    time: `${get("hour")}:${get("minute")}`,
  };
}

async function enqueueAutomatic(settings: Json) {
  if (!settings.auto_enabled || !settings.agent_id) return 0;
  const clock = localClock(new Date(), String(settings.timezone || "UTC"));
  if (!(settings.days_of_week as number[]).includes(clock.weekday)) return 0;
  const times = (settings.publish_times as string[]).filter(validTime);
  if (!times.includes(clock.time)) return 0;
  const topics = (settings.enabled_topic_slugs as string[]) ?? [];
  if (!topics.length) return 0;
  const prefix = `auto:${settings.agent_id}:${clock.date}:`;
  const { data: daily, error: dailyError } = await service.from("wm_ai_scheduled_posts")
    .select("id").like("idempotency_key", `${prefix}%`);
  if (dailyError) throw new Error(dailyError.message);
  if ((daily?.length ?? 0) >= Number(settings.daily_limit)) return 0;
  const slot = times.indexOf(clock.time);
  const topicSlug = topics[slot % topics.length];
  const { data: topic, error: topicError } = await service.from("wm_ai_topics")
    .select("slug,name_ar,name_en").eq("slug", topicSlug).eq("is_enabled", true).maybeSingle();
  if (topicError) throw new Error(topicError.message);
  if (!topic) return 0;
  const topicText = settings.language === "en" ? topic.name_en : topic.name_ar;
  const idempotency = `${prefix}${clock.time}:${topicSlug}`;
  const { error: insertError } = await service.from("wm_ai_scheduled_posts").insert({
    agent_id: settings.agent_id,
    provider_id: null,
    topic_slug: topicSlug,
    topic: topicText,
    status: "queued",
    requires_review: shouldRequireReview(settings, topic, topicText),
    idempotency_key: idempotency,
  });
  if (insertError && insertError.code !== "23505") throw new Error(insertError.message);
  return insertError ? 0 : 1;
}

async function runScheduler() {
  const { data: settings, error: settingsError } = await service.from("wm_ai_publishing_settings").select("*").eq("id", 1).single();
  if (settingsError) throw new Error(settingsError.message);
  const { data: run, error: runError } = await service.from("wm_ai_scheduler_runs").insert({ status: "running" }).select("id").single();
  if (runError) throw new Error(runError.message);
  let queued = 0;
  const problems: string[] = [];
  try {
    queued = await enqueueAutomatic(settings);
    const now = nowIso();
    const queries = await Promise.all([
      service.from("wm_ai_scheduled_posts").select("id,status,attempt_count,next_attempt_at,publish_at,requires_review,created_at")
        .eq("status", "queued").order("created_at").limit(3),
      service.from("wm_ai_scheduled_posts").select("id,status,attempt_count,next_attempt_at,publish_at,requires_review,created_at")
        .eq("status", "failed").lte("next_attempt_at", now).order("created_at").limit(3),
      service.from("wm_ai_scheduled_posts").select("id,status,attempt_count,next_attempt_at,publish_at,requires_review,created_at")
        .eq("status", "scheduled").eq("requires_review", false).lte("publish_at", now).order("created_at").limit(3),
    ]);
    const dueError = queries.find((query) => query.error)?.error;
    if (dueError) throw new Error(dueError.message);
    const due = [...new Map(queries.flatMap((query) => query.data ?? []).map((post) => [post.id, post])).values()]
      .sort((a, b) => Date.parse(a.created_at ?? "") - Date.parse(b.created_at ?? "")).slice(0, 3);
    for (const post of due) {
      try {
        if (post.status === "scheduled") {
          await publishPost(post.id);
          continue;
        }
        if (post.status === "failed") {
          const { error: retryError } = await service.from("wm_ai_scheduled_posts")
            .update({ status: "queued", last_error: null }).eq("id", post.id);
          if (retryError) throw new Error(retryError.message);
        }
        const generated = await generatePost(post.id);
        if (generated.status === "review") continue;
      } catch (error) {
        const { data: current } = await service.from("wm_ai_scheduled_posts").select("attempt_count").eq("id", post.id).maybeSingle();
        const attempt = Number(current?.attempt_count ?? post.attempt_count ?? 0) + 1;
        const retryAt = attempt < 5 ? new Date(Date.now() + Math.min(60, 2 ** attempt) * 60000).toISOString() : null;
        const message = error instanceof Error ? error.message.slice(0, 1000) : "Scheduled publication failed.";
        await service.from("wm_ai_scheduled_posts").update({
          status: "failed",
          attempt_count: attempt,
          next_attempt_at: retryAt,
          last_error: message,
        }).eq("id", post.id);
        problems.push(`${post.id}: ${message}`);
      }
    }
    const result = { queued, processed: due.length, errors: problems };
    await service.from("wm_ai_scheduler_runs").update({ status: "succeeded", details: result, completed_at: nowIso() }).eq("id", run.id);
    return result;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Scheduler failed.";
    await service.from("wm_ai_scheduler_runs").update({ status: "failed", error_message: message, completed_at: nowIso() }).eq("id", run.id);
    throw error;
  }
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);
  try {
    const length = Number(request.headers.get("content-length") ?? 0);
    if (length > 50000) return json({ error: "Request is too large." }, 413);
    const input = await request.json() as Json;
    const action = cleanText(input.action, 50);
    if (action === "run-scheduler") {
      const expected = required("AI_SCHEDULER_SECRET");
      if (!request.headers.get("x-scheduler-secret") ||
        request.headers.get("x-scheduler-secret") !== expected) {
        return json({ error: "Scheduler authentication failed." }, 401);
      }
      return json({ result: await runScheduler() });
    }

    const { user } = await requireAdmin(request);
    if (action === "dashboard") return json(await dashboard());
    if (action === "save-provider") return json({ provider: await upsertProvider(user.id, input) });
    if (action === "delete-provider") {
      if (!isUuid(input.id)) throw new Error("Select a valid provider.");
      const { error } = await service.from("wm_ai_providers").delete().eq("id", input.id);
      if (error) throw new Error(error.message);
      await audit(user.id, "ai_provider_deleted", "provider", input.id);
      return json({ ok: true });
    }
    if (action === "test-provider") return json({ test: await testProvider(input) });
    if (action === "save-agent") return json({ agent: await saveAgent(user.id, input) });
    if (action === "save-dashboard") return json(await saveFeedList(user.id, input));
    if (action === "generate-post") return json({ post: await createPostTask(user.id, input, input.require_review === true) });
    if (action === "approve-post") {
      if (!isUuid(input.id)) throw new Error("Select a valid post.");
      const { data: post, error } = await service.from("wm_ai_scheduled_posts").select("id,status,publish_at")
        .eq("id", input.id).single();
      if (error) throw new Error(error.message);
      if (!["review", "scheduled"].includes(post.status)) throw new Error("This post is not waiting for approval.");
      const future = post.publish_at && new Date(post.publish_at).getTime() > Date.now();
      const { error: updateError } = await service.from("wm_ai_scheduled_posts").update({
        requires_review: false,
        status: future ? "scheduled" : "publishing",
      }).eq("id", post.id);
      if (updateError) throw new Error(updateError.message);
      const articleId = future ? null : await publishPost(post.id);
      await audit(user.id, "ai_post_approved", "scheduled_post", post.id);
      return json({ ok: true, article_id: articleId });
    }
    if (action === "edit-post") {
      if (!isUuid(input.id)) throw new Error("Select a valid AI post.");
      const title = cleanText(input.title, 240);
      const body = cleanText(input.body, 5000);
      if (!title || !body) throw new Error("A headline and body are required.");
      const { data: post, error } = await service.from("wm_ai_scheduled_posts")
        .select("id,status,article_id").eq("id", input.id).single();
      if (error) throw new Error(error.message);
      const { error: updateError } = await service.from("wm_ai_scheduled_posts")
        .update({ title, body }).eq("id", post.id);
      if (updateError) throw new Error(updateError.message);
      if (post.article_id) {
        const { error: articleError } = await service.from("wm_news_articles")
          .update({ title, body }).eq("id", post.article_id);
        if (articleError) throw new Error(articleError.message);
      }
      await audit(user.id, "ai_post_edited", "scheduled_post", post.id);
      return json({ ok: true });
    }
    if (action === "cancel-post") {
      if (!isUuid(input.id)) throw new Error("Select a valid post.");
      const { data: post, error } = await service.from("wm_ai_scheduled_posts").select("status").eq("id", input.id).single();
      if (error) throw new Error(error.message);
      if (post.status === "published") throw new Error("Published posts cannot be cancelled here.");
      const { error: updateError } = await service.from("wm_ai_scheduled_posts")
        .update({ status: "cancelled", last_error: null }).eq("id", input.id);
      if (updateError) throw new Error(updateError.message);
      await audit(user.id, "ai_post_cancelled", "scheduled_post", input.id);
      return json({ ok: true });
    }
    if (action === "delete-post") {
      if (!isUuid(input.id)) throw new Error("Select a valid post.");
      const { data: post, error } = await service.from("wm_ai_scheduled_posts").select("id,status,article_id").eq("id", input.id).single();
      if (error) throw new Error(error.message);
      if (post.article_id) {
        const { error: articleError } = await service.from("wm_news_articles").delete().eq("id", post.article_id);
        if (articleError) throw new Error(articleError.message);
      }
      const { error: deleteError } = await service.from("wm_ai_scheduled_posts").delete().eq("id", input.id);
      if (deleteError) throw new Error(deleteError.message);
      await audit(user.id, "ai_post_deleted", "scheduled_post", input.id, { previous_status: post.status });
      return json({ ok: true });
    }
    if (action === "chat-plan") {
      const command = cleanText(input.command, 2000);
      if (!command) throw new Error("Enter a command for AI Publisher.");
      return json({ plan: await planChat(user.id, command) });
    }
    if (action === "confirm-chat") {
      if (!isUuid(input.command_id)) throw new Error("Submit a valid confirmation.");
      return json({ result: await confirmChat(user.id, input.command_id) });
    }
    if (action === "cancel-chat") {
      if (!isUuid(input.command_id)) throw new Error("Submit a valid command.");
      const { error } = await service.from("wm_ai_admin_commands").update({ status: "cancelled" })
        .eq("id", input.command_id).eq("actor_id", user.id).eq("status", "pending_confirmation");
      if (error) throw new Error(error.message);
      await audit(user.id, "ai_chat_command_cancelled", "admin_command", input.command_id);
      return json({ ok: true });
    }
    if (action === "ai-comment-reply") return json({ reply: await replyToComment(user.id, input) });
    return json({ error: "Unknown AI Publisher action." }, 400);
  } catch (error) {
    const message = error instanceof Error ? error.message : "The AI Publisher request failed.";
    console.error("AI Publisher request failed:", message);
    return json({ error: message }, 400);
  }
});

# Z media

The original site is retained and extended in place. The UI continues to use the site's existing colors, typography, globe, cards, and layouts. Supabase Auth, Postgres RLS, and Storage are the data and authorization layer.

## Run locally

1. Install Node.js 20 or newer.
2. Copy `.env.example` to `.env` and set `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` for the project. These are the public Supabase URL and publishable client key; do not use a secret or service-role key.
3. Run `npm install`, then `npm start`.
4. Open `http://localhost:3000`. The Express server serves `index.html`, `profile.html`, `admin.html`, assets, and the authenticated REST API. Without the Supabase environment variables, static pages and `/api/health` still run; authenticated API routes return a JSON 503 until configured.
5. To check JavaScript syntax, run `npm run check`.

The public news CRUD, comments, likes, media operations, and admin user list use the Supabase browser SDK with user sessions and database RLS; the user-list RPC checks administrator access in the database. The Express API exposes health, the current user's own profile, and user moderation. Requests requiring a user must include that user's Supabase access token. User blocking additionally requires the server-only service-role key.

## Supabase SQL and Auth

1. Review and run the complete `supabase.sql` file in the Supabase SQL Editor as the project owner. It is additive and safe to re-run for the existing database schema; it does not drop existing tables or user data. It provisions the profile, administrator, category, news, comment, like, view-deduplication, statistics, RLS, Storage, and post-watermark setup. It also enrolls comments in `supabase_realtime` when that publication exists.
2. In **Authentication → URL Configuration**, set the production Site URL and allow the exact root callback URL for the deployed site (for example `https://your-site.example/`) and `http://localhost:3000/`. Registration confirmation and password recovery both return to that URL. Email changes use the same verified-email redirect.
3. Configure Auth email confirmation and delivery/SMTP in the Supabase Dashboard. This UI uses email/password Auth; phone login is not enabled. The `SUPABASE_PUBLISHABLE_KEY` is safe for browser use only because RLS is enabled.
4. SQL creates the public `wm-media` Storage bucket with a 100 MiB object cap and image/video MIME allowlist. Public news media is readable; users can manage files only in their own `avatars/<auth-user-id>/` path, and administrators can manage files in `news/` and AI avatars.

## The three administrator accounts

1. Create and confirm the three accounts through the site's registration form.
2. Find their UUIDs in SQL Editor:

   ```sql
   select id, email
   from auth.users
   where email in ('admin1@example.com', 'admin2@example.com', 'admin3@example.com');
   ```

3. As the project owner, insert their actual UUIDs and names into `public.wm_admins`:

   ```sql
   insert into public.wm_admins (user_id, display_name, avatar_path)
   values
     ('UUID-1', 'Admin One', null),
     ('UUID-2', 'Admin Two', null),
     ('UUID-3', 'Admin Three', null);
   ```

   Replace all example values before running. SQL credentials/passwords are not needed. Administrators may manage the three admin entries in the dashboard; the database enforces the three-account limit and only an existing admin may grant/revoke another admin. Ordinary users cannot grant themselves admin access.
4. Sign in at `/admin.html`. The dashboard waits for the real Auth session and database role check before revealing protected screens.
5. User block/unblock actions require `SUPABASE_SERVICE_ROLE_KEY` on the Express server. AI Publisher actions require deploying `supabase/functions/ai-publisher` and configuring its `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `AI_PROVIDER_ENCRYPTION_KEY` secrets.

## Express deployment

- Deploy `server.js` on a Node.js host with the project files, run `npm ci` after committing `package-lock.json`, and set the variables in `.env.example` in the host's environment. Keep `.env` private.
- Set `PUBLIC_SITE_URL` to the canonical public origin (for example `https://zmedia.example`). The Node server uses it for canonical and Open Graph URLs; if omitted, it uses the incoming request origin.
- Serve the frontend from the same Express origin where possible. If a static host such as GitHub Pages serves the UI separately, deploy Express on a Node-capable host, set `CORS_ORIGINS` to the exact static-site origin, set `<meta name="wm-api-url" content="https://your-api-host">` in `admin.html` for user blocking, and set `wm-public-url` in `index.html` to the Express public origin so shared post links resolve to server-rendered metadata. Add that origin to Supabase Auth's allowed redirect URLs.
- Set `PORT` to the host-provided port. The API rate-limits requests. The service-role key is only needed server-side for user moderation; never expose it to the browser. Account passwords are handled by Supabase Auth.

### Post sharing and database safety

- The home page includes standard Open Graph and Twitter metadata plus the Z MEDIA favicon/social image. When Express serves `/?article=<uuid>`, it reads that published article from Supabase and returns article-specific title, description, canonical URL, and public Storage image in the HTML response, before browser JavaScript runs. Keep the public website on this Node server (or proxy its root requests through it) for per-post previews; a static-only host cannot generate dynamic per-article metadata.
- A shared post URL keeps the article UUID in the `article` query parameter. The browser loads that exact published row even when it is older than the first paginated page.
- `supabase.sql` defines persistent comments, unique per-user post likes (`wm_news_likes` primary key on article/user), comment and post statistics, RLS permissions, storage, and optional comments Realtime enrollment. Reapply the complete SQL after deploying this update: it replaces the comment-page RPC with offset pagination and adds a trigger/RLS guard that limits replies to one level without deleting comments.
- The SQL setup is intentionally additive and preserves existing users, posts, and comments. Do not drop/recreate the database to install it; a reset would permanently erase accounts, posts, likes, comments, and media references.
- For an existing installation, run `supabase/fix_database.sql` after `supabase.sql` in the Supabase SQL Editor. The migration checks for the project's existing `wm_*` base tables before applying comment pagination, one-level reply enforcement, RLS/grants, query indexes, and idempotent view counting. It does not create unused `posts`, `post_images`, or notifications tables. Review the migration output for errors before deploying the matching frontend.

### Deploying the API on Render

1. Push this repository to GitHub and create a Render Blueprint from it; Render will use `render.yaml`.
2. In Render, set `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `PUBLIC_SITE_URL`, and `SUPABASE_SERVICE_ROLE_KEY` as environment values. Keep the service-role key private; do not put it in GitHub or `admin.html`.
3. After deployment, copy the Render service's `https://….onrender.com` URL. It is different from the GitHub Pages URL.
4. Set the `wm-api-url` meta tag in `admin.html` and the `wm-public-url` meta tag in `index.html` to that Render URL, then push the frontend change so GitHub Pages redeploys. Shared post URLs will then open on Express, where their Open Graph metadata is generated. The Blueprint already allows the GitHub Pages origin through `CORS_ORIGINS`.

## Delivered behavior and test limits

- Locale menu switches Arabic/RTL and English/LTR; the category filter is a dark red/black floating menu.
- Visitors can search, filter, read, and share published news. Full article text and inline comments are available on the home page; commenting, liking, and saving require sign-in. Ownership and admin permissions are enforced in RLS.
- After successful sign-in or registration with an active session, the existing home-page profile dialog opens. It provides liked/saved articles, display-name/avatar editing, email change with Supabase verification, password change, and sign-out. Supabase Auth persists its session in browser storage by default.
- The existing admin page retains its structure and now has a logo intro, password visibility toggle, authenticated news/media/category/comment/user/admin management, and database-derived stats.
- News covers use lazy loading, width-only responsive WebP transformations when Supabase Image Transformations are available, natural image proportions, and an original-image fallback; the first cover is prioritized. Image viewing and downloading are explicit actions. Videos are deferred until playback. Article views are deduplicated per signed-in account or persistent anonymous browser ID, and the home page loads 12 articles at a time. Uploaded images continue to be optimized to WebP when supported, with cancellable upload progress. SQL/database end-to-end behavior requires applying the SQL and configuring the Supabase Auth project. Do not claim account, upload, or RLS flows have passed until tested against that configured project.

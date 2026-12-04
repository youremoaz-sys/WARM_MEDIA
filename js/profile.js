const $ = (selector) => document.querySelector(selector);
const root = document.documentElement;
const copy = {
  ar: {
    title: "الملف الشخصي",
    posts: "منشوراتي",
    noPosts: "لا توجد منشورات بعد.",
    loading: "جارٍ تحميل الملف الشخصي…",
    signIn: "يجب تسجيل الدخول لعرض الملف الشخصي.",
    home: "الرئيسية",
    signOut: "تسجيل الخروج",
    error: "تعذر تحميل الملف الشخصي. حاول مجددًا.",
    signedOut: "تعذر تسجيل الخروج.",
    defaultName: "مستخدم",
  },
  en: {
    title: "Profile",
    posts: "My posts",
    noPosts: "No posts yet.",
    loading: "Loading profile…",
    signIn: "Sign in to view your profile.",
    home: "Home",
    signOut: "Sign out",
    error: "Could not load the profile. Try again.",
    signedOut: "Could not sign out.",
    defaultName: "User",
  },
};
let language = "ar";
try {
  const preferences = JSON.parse(localStorage.getItem("wm") || "{}");
  language = preferences.lang === "en" ? "en" : "ar";
  if (preferences.p) root.style.setProperty("--p", preferences.p);
  if (preferences.s) root.style.setProperty("--s", preferences.s);
  if (preferences.theme) root.dataset.theme = preferences.theme === "light" ? "light" : "dark";
} catch {
  language = "ar";
}
const text = copy[language];
const escapeHtml = (value) => String(value ?? "").replace(/[&<>"]/g, (character) => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
}[character]));
const status = (message) => {
  $("#profile-status").textContent = message;
  $("#profile-status").hidden = false;
  $("#profile-content").hidden = true;
};
const toast = (message) => {
  const element = $("#toast");
  element.textContent = message;
  element.classList.add("on");
  setTimeout(() => element.classList.remove("on"), 1800);
};

root.lang = language;
root.dir = language === "ar" ? "rtl" : "ltr";
$("#profile-title").textContent = text.title;
$("#profile-posts-title").textContent = text.posts;
$("#profile-signout").textContent = text.signOut;
document.querySelector("[data-profile-home]").textContent = text.home;
status(text.loading);

const SUPABASE_URL = "https://jntlxhkftcdbepkfppdi.supabase.co";
const SUPABASE_KEY = "sb_publishable_KIyYdrrserJ07BVMm8BDhw_Phb-X7No";
const sb = window.supabase?.createClient(SUPABASE_URL, SUPABASE_KEY);
if (!sb) {
  status(text.error);
} else {
  const avatarUrl = (path) => path ? sb.storage.from("wm-media").getPublicUrl(path).data.publicUrl : "";
  const render = async (user) => {
    const [{ data: profile, error: profileError }, { data: posts, error: postsError }] = await Promise.all([
      sb.from("wm_profiles").select("display_name,avatar_path,created_at").eq("user_id", user.id).maybeSingle(),
      sb.from("wm_news_articles").select("id,title,image_path,published_at")
        .eq("author_id", user.id).eq("status", "published").order("published_at", { ascending: false }),
    ]);
    if (profileError || postsError) throw profileError || postsError;

    const name = profile?.display_name || user.user_metadata?.display_name || text.defaultName;
    const image = avatarUrl(profile?.avatar_path);
    const initial = escapeHtml(name.trim().charAt(0).toUpperCase() || text.defaultName.charAt(0));
    $("#profile-summary").innerHTML = `<span class="av profile-page-avatar"><span class="av-initial">${initial}</span>${image ? `<img src="${escapeHtml(image)}" alt="" decoding="async">` : ""}</span><div><b>${escapeHtml(name)}</b><p>${escapeHtml(user.email || "")}</p></div>`;
    $("#profile-posts").innerHTML = posts?.length
      ? posts.map((post) => `<a class="wm-profile-post" href="index.html?article=${encodeURIComponent(post.id)}">${post.image_path ? `<img src="${escapeHtml(avatarUrl(post.image_path))}" alt="" loading="lazy" decoding="async">` : ""}<span>${escapeHtml(post.title)}</span></a>`).join("")
      : `<p class="empty">${text.noPosts}</p>`;
    $("#profile-status").hidden = true;
    $("#profile-content").hidden = false;
  };

  sb.auth.getSession().then(({ data, error }) => {
    if (error) {
      status(text.error);
      return;
    }
    if (!data.session) {
      status(text.signIn);
      setTimeout(() => location.replace("index.html"), 900);
      return;
    }
    return render(data.session.user).catch(() => status(text.error));
  }).catch(() => status(text.error));

  $("#profile-signout").addEventListener("click", async () => {
    const { error } = await sb.auth.signOut();
    if (error) {
      toast(text.signedOut);
      return;
    }
    location.replace("index.html");
  });
}

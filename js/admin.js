const $=s=>document.querySelector(s),R=document.documentElement;
const SUPABASE_URL="https://jntlxhkftcdbepkfppdi.supabase.co",SUPABASE_KEY="sb_publishable_KIyYdrrserJ07BVMm8BDhw_Phb-X7No";
const sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);
const configuredApiBase=document.querySelector('meta[name="wm-api-url"]')?.content.trim().replace(/\/$/,"")||"";
const API_BASE=configuredApiBase||location.origin;
const apiNeedsConfiguration=!configuredApiBase&&location.hostname.endsWith(".github.io");
const intro=$("#admin-intro"),ad=$("#ad");
let resolveIntro;
const introReady=new Promise(resolve=>{resolveIntro=resolve});
setTimeout(()=>{intro.classList.add("intro-leave");setTimeout(()=>{intro.hidden=true;resolveIntro()},600)},1450);
let previewUrls=[];
function clearPreviewUrls(){previewUrls.forEach(url=>URL.revokeObjectURL(url));previewUrls=[]}
function previewUrl(file){const url=URL.createObjectURL(file);previewUrls.push(url);return url}
const T={ar:{login:"دخول لوحة الإدارة",email:"البريد الإلكتروني",password:"كلمة المرور",enter:"دخول",bad:"هذا الحساب لا يملك صلاحية الإدارة.",art:"الأخبار",cm:"إدارة التعليقات",users:"المستخدمون",cats:"التصنيفات",files:"الملفات",settings:"إعدادات الموقع",new:"خبر جديد",edit:"تعديل",title:"عنوان الخبر",au:"اسم الكاتب",body:"نص الخبر",img:"الصورة الرئيسية",br:"خبر عاجل",save:"حفظ الخبر",draft:"حفظ كمسودة",source:"المصدر أو الجهة المرسلة",extras:"صور إضافية",videos:"فيديوهات",submissionComment:"تعليق المنشور",adminComment:"إضافة تعليق باسم المسؤول",detach:"إزالة من المنشور",noFiles:"لا توجد ملفات.",unassigned:"غير مرتبط بخبر",commentTooLong:"يجب ألا يتجاوز التعليق 300 حرف.",need:"اكتب عنوان الخبر ونصه",exit:"العودة للموقع",noNews:"لا توجد أخبار.",noCm:"لا توجد تعليقات.",del:"حذف",saved:"تم الحفظ",out:"خروج",nA:"الأخبار",nB:"المستخدمون",nC:"التعليقات",views:"المشاهدات",sure:"متأكد من الحذف؟",catsList:["عالمي","محلي","تقنية","اقتصاد","رياضة","تحليلات"],panel:"لوحة الإدارة",publish:"نشر",name:"اسم التصنيف",add:"إضافة",draftLabel:"مسودة",published:"منشور",media:"صورة أو فيديو غير مدعوم أو تجاوز حجم 100MB.",unauth:"سجّل الدخول بحساب مسؤول مُعتمد.",admin:"Admin",verified:"موثّق",category:"التصنيف",status:"الحالة",makeAdmin:"تعيين مسؤول",removeAdmin:"إزالة صلاحية المسؤول",adminLimit:"الحد الأعلى ثلاثة مسؤولين",showPassword:"إظهار كلمة المرور",hidePassword:"إخفاء كلمة المرور",block:"حظر",unblock:"إلغاء الحظر",blocked:"محظور",active:"نشط",profileSettings:"تحديث ملف المسؤول",theme:"الثيم العام",primary:"اللون الأساسي",secondary:"اللون الثانوي",legalVersion:"إصدار الشروط والخصوصية",saveSettings:"حفظ الإعدادات",commentPlaceholder:"اكتب التعليق (حتى 300 حرف)",selfBlock:"لا يمكنك حظر حسابك الحالي."},
en:{login:"Admin sign in",email:"Email",password:"Password",enter:"Sign in",bad:"This account is not an administrator.",art:"Articles",cm:"Comments",users:"Users",cats:"Categories",files:"Files",settings:"Site settings",new:"New article",edit:"Edit",title:"Headline",au:"Author name",body:"Article text",img:"Cover image",br:"Breaking news",save:"Publish article",draft:"Save draft",source:"Source or submitting organization",extras:"Additional images",videos:"Videos",submissionComment:"Post comment",adminComment:"Add a comment as admin",detach:"Remove from article",noFiles:"No files found.",unassigned:"Not attached to an article",commentTooLong:"The comment must be 300 characters or fewer.",need:"Enter a headline and article text",exit:"Back to site",noNews:"No articles.",noCm:"No comments.",del:"Delete",saved:"Saved",out:"Sign out",nA:"Articles",nB:"Users",nC:"Comments",views:"Views",sure:"Delete this item?",catsList:["World","Local","Tech","Economy","Sports","Analysis"],panel:"Admin panel",publish:"Publish",name:"Category name",add:"Add",draftLabel:"Draft",published:"Published",media:"Unsupported file or size exceeds 100MB.",unauth:"Sign in with an approved administrator account.",admin:"Admin",verified:"Verified",category:"Category",status:"Status",makeAdmin:"Make admin",removeAdmin:"Remove admin",adminLimit:"Up to three administrators",showPassword:"Show password",hidePassword:"Hide password",block:"Block",unblock:"Unblock",blocked:"Blocked",active:"Active",profileSettings:"Update admin profile",theme:"Global theme",primary:"Primary color",secondary:"Secondary color",legalVersion:"Terms and privacy version",saveSettings:"Save settings",commentPlaceholder:"Write a comment (up to 300 characters)",selfBlock:"You cannot block your current account."}};
let lang="ar",tab="news",adminUser=null,profile=null,editing=null,articles=[],comments=[],users=[],categories=[],mediaFiles=[],aiData=null,aiEditingProvider=null,aiEditingAgent=null,aiEditingPost=null,aiChatMessages=[],aiPendingPlan=null,settings={theme:"red",primary_color:"#ff2a2a",secondary_color:"#7a0b12",legal_version:"1.0"},busy=false,checkedSessionId,authorizedAdmin=false;
try{lang=JSON.parse(localStorage.getItem("wm")||"{}").lang||"ar"}catch(e){}
const L=()=>T[lang],esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const AI=()=>lang==="ar"?{
 tab:"AI Publisher",providers:"نماذج الذكاء الاصطناعي",provider:"النموذج",providerName:"اسم النموذج",providerType:"المزود",endpoint:"API Endpoint",apiKey:"API Key (يُحفظ مشفراً)",modelId:"Model ID",enabled:"مفعّل",test:"اختبار الاتصال",save:"حفظ",newProvider:"إضافة نموذج",agents:"حسابات AI",agentName:"اسم الحساب",bio:"نبذة تعريفية",avatar:"صورة الحساب",verified:"موثّق",active:"نشط",allowReplies:"السماح بردود AI",settings:"إعدادات النشر",automatic:"النشر التلقائي",dailyLimit:"الحد اليومي",timezone:"المنطقة الزمنية",days:"أيام النشر (1=الإثنين..7=الأحد)",times:"المواعيد (HH:MM، افصل بفاصلة)",topics:"المجالات: slug|الاسم العربي|English name|sensitive|enabled",language:"لغة النشر",style:"أسلوب الكتابة",length:"الحد الأقصى للأحرف",agent:"حساب النشر",review:"مراجعة بشرية قبل النشر",aiReplies:"السماح بردود AI",feeds:"مصادر RSS: الاسم|رابط HTTPS|topic slug|enabled",saveSettings:"حفظ إعدادات AI",manual:"إنشاء منشور بمساعدة AI",topic:"المجال أو الموضوع",schedule:"موعد النشر اختياري",generate:"إنشاء للمراجعة/الجدولة",chat:"مساعد الأدمن الذكي",chatPlaceholder:"اكتب أمرًا بالعربية أو الإنجليزية…",send:"إرسال",confirm:"تأكيد التنفيذ",cancel:"إلغاء",posts:"المنشورات المجدولة والمراجعة",logs:"سجل العمليات",status:"الحالة",approve:"موافقة ونشر/جدولة",delete:"حذف",edit:"تعديل",run:"حالة المجدول",noAI:"لم يتم إعداد AI بعد.",success:"تم",feedDelete:"حذف مصدر",busy:"جارٍ التنفيذ…"
}:{
 tab:"AI Publisher",providers:"AI models",provider:"Model",providerName:"Model name",providerType:"Provider",endpoint:"API endpoint",apiKey:"API key (encrypted at rest)",modelId:"Model ID",enabled:"Enabled",test:"Test connection",save:"Save",newProvider:"Add model",agents:"AI accounts",agentName:"Account name",bio:"Biography",avatar:"Account image",verified:"Verified",active:"Active",allowReplies:"Allow AI replies",settings:"Publishing settings",automatic:"Automatic publishing",dailyLimit:"Daily limit",timezone:"Time zone",days:"Publishing days (1=Mon…7=Sun)",times:"Times (HH:MM, comma separated)",topics:"Topics: slug|Arabic name|English name|sensitive|enabled",language:"Post language",style:"Writing style",length:"Maximum characters",agent:"Publishing account",review:"Require human review",aiReplies:"Allow AI replies",feeds:"RSS sources: name|HTTPS URL|topic slug|enabled",saveSettings:"Save AI settings",manual:"Generate a post with AI",topic:"Topic",schedule:"Optional publish time",generate:"Generate for review/schedule",chat:"AI admin assistant",chatPlaceholder:"Write a command in Arabic or English…",send:"Send",confirm:"Confirm action",cancel:"Cancel",posts:"Scheduled and review posts",logs:"Activity log",status:"Status",approve:"Approve/publish/schedule",delete:"Delete",edit:"Edit",run:"Scheduler status",noAI:"AI Publisher is not configured.",success:"Done",feedDelete:"Delete feed",busy:"Working…"
};
const toast=m=>{const t=$("#toast");t.textContent=m;t.classList.add("on");setTimeout(()=>t.classList.remove("on"),1800)};
const apiText=()=>lang==="ar"?{
 invalid:"استجابة غير صالحة من الخادم. تحقق من رابط API وإعدادات الخادم.",
 unavailable:"تعذر الاتصال بالخادم. تحقق من تشغيله ثم حاول مجددًا.",
 failed:"تعذر إكمال طلب API."
}:{
 invalid:"The server returned an invalid response. Check the API URL and server configuration.",
 unavailable:"Could not reach the server. Check that it is running and try again.",
 failed:"The API request could not be completed."
};
const moderationApiText=()=>lang==="ar"
 ?"حظر المستخدمين يحتاج خادم API منفصلاً. انشر server.js وحدد رابطه في إعداد wm-api-url داخل admin.html."
 :"User blocking requires a separate API server. Deploy server.js and set its URL in admin.html's wm-api-url.";
function adminAuthErrorText(error){
 const code=String(error?.code||"").toLowerCase(),message=String(error?.message||"");
 if(["invalid_credentials","user_not_found"].includes(code)||/invalid login credentials/i.test(message))
  return lang==="ar"?"البريد الإلكتروني أو كلمة المرور غير صحيحة.":"Email or password is incorrect.";
 if(code==="email_not_confirmed")
  return lang==="ar"?"يرجى تأكيد بريدك الإلكتروني قبل تسجيل الدخول.":"Confirm your email address before signing in.";
 return L().bad;
}
async function apiResponseJson(response){
 const contentType=response.headers.get("content-type")||"";
 const isJson=/application\/(?:[\w.-]+\+)?json/i.test(contentType);
 if(!response.ok){
  if(!isJson)throw new Error(apiText().invalid);
  let result;
  try{result=await response.json()}catch{throw new Error(apiText().invalid)}
  throw new Error(result.error||apiText().failed);
 }
 if(!isJson){await response.text();throw new Error(apiText().invalid)}
 try{return await response.json()}catch{throw new Error(apiText().invalid)}
}
function apiFetchError(error){
 return error instanceof TypeError?apiText().unavailable:(error.message||apiText().failed);
}
const logo='<a class="logo" href="index.html" aria-label="Z MEDIA"><span class="brand-wordmark"><svg class="brand-z" viewBox="0 0 58 56" aria-hidden="true"><path d="M5 7h48L7 47h50"></path></svg><span class="brand-nm">MEDIA</span></span><img class="hm" src="hm-logo.svg" alt="HM"></a>';
const passwordIcon=visible=>`<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>${visible?'<path d="m3 3 18 18"/>':""}</svg>`;
const pubUrl=path=>path?sb.storage.from("wm-media").getPublicUrl(path).data.publicUrl:"";
function paint(){R.lang=lang;R.dir=lang==="ar"?"rtl":"ltr";try{const st=JSON.parse(localStorage.getItem("wm")||"{}");R.style.setProperty("--p",st.p||"#ff2a2a");R.style.setProperty("--s",st.s||"#7a0b12");R.dataset.theme=st.theme==="light"?"light":"dark"}catch(e){}}
function gate(message=""){
 introReady.then(()=>{if(authorizedAdmin)return;paint();ad.hidden=false;ad.innerHTML=`<div class="gate">${logo}<h2 style="margin:6px 0 0">${L().login}</h2>${message?`<p>${esc(message)}</p>`:""}<form id="login-form"><input name="email" type="email" placeholder="${L().email}" autocomplete="username" required><label class="admin-password-field"><input name="password" type="password" placeholder="${L().password}" autocomplete="current-password" required minlength="8"><button type="button" class="password-toggle" data-admin-password aria-label="${L().showPassword}" aria-pressed="false">${passwordIcon(false)}</button></label><button class="btn" type="submit">${L().enter}</button></form><a href="index.html" style="color:var(--p);font-size:.9rem">${L().exit}</a></div>`;
 });
}
async function checkAdmin(session){
 adminUser=session?.user||null;profile=null;
 const sessionId=adminUser?.id||"";if(checkedSessionId===sessionId)return;checkedSessionId=sessionId;
 authorizedAdmin=false;
 if(!adminUser){gate();return}
 const [adminResult,profileResult]=await Promise.all([
  sb.from("wm_admins").select("user_id,display_name,avatar_path").eq("user_id",adminUser.id).maybeSingle(),
  sb.from("wm_profiles").select("display_name,avatar_path").eq("user_id",adminUser.id).maybeSingle()
 ]);
 if(adminResult.error||profileResult.error){checkedSessionId=undefined;toast((adminResult.error||profileResult.error).message);gate();return}
 if(!adminResult.data){gate(L().bad);return}
 profile={...adminResult.data,avatar_path:adminResult.data.avatar_path||profileResult.data?.avatar_path||null};
 if(!await refreshData()){checkedSessionId=undefined;adminUser=null;gate(L().unauth);return}
 authorizedAdmin=true;
 await cinematicReveal();render();
}
async function cinematicReveal(){
 await introReady;ad.hidden=true;intro.hidden=false;intro.classList.remove("intro-leave");
 await new Promise(resolve=>setTimeout(resolve,250));intro.classList.add("intro-leave");
 await new Promise(resolve=>setTimeout(resolve,550));intro.hidden=true;ad.hidden=false;
}
async function refreshData(){
 const [news,cm,catsResult,settingsResult]=await Promise.all([
  sb.from("wm_news_articles").select("*").order("created_at",{ascending:false}),
  sb.from("wm_news_comments").select("id,article_id,author_id,parent_id,content,is_featured,created_at").order("created_at",{ascending:false}),
  sb.from("wm_categories").select("id,name_ar,name_en,position").order("position"),
  sb.from("wm_site_settings").select("theme,primary_color,secondary_color,legal_version").eq("id",1).maybeSingle()
 ]);
 const fail=news.error||cm.error||catsResult.error||settingsResult.error;if(fail){toast(fail.message);return false}
 const {data:userRows,error:userError}=await sb.rpc("wm_admin_list_users");
 if(userError){toast(userError.message||L().unauth);return false}
 const userIds=(userRows||[]).map(user=>user.user_id);
 const {data:moderationRows,error:moderationError}=userIds.length
  ?await sb.from("wm_user_moderation").select("user_id").in("user_id",userIds)
  :{data:[],error:null};
 if(moderationError){toast(moderationError.message||L().unauth);return false}
 const blockedUsers=new Set((moderationRows||[]).map(row=>row.user_id));
 users=(userRows||[]).map(user=>({...user,is_blocked:blockedUsers.has(user.user_id)}));
 articles=news.data||[];comments=cm.data||[];categories=catsResult.data||[];settings=settingsResult.data||settings;return true;
}
function render(){
 clearPreviewUrls();
 paint();const l=L(),name=profile?.display_name||adminUser.email||"Admin";
 const stats=`<div class="stats"><div class="stat"><b>${articles.length}</b><span>${l.nA}</span></div><div class="stat"><b>${users.length}</b><span>${l.nB}</span></div><div class="stat"><b>${comments.length}</b><span>${l.nC}</span></div><div class="stat"><b>${articles.reduce((n,a)=>n+Number(a.view_count||0),0)}</b><span>${l.views}</span></div></div>`;
 const items=[["news",l.art,"M4 5h16v14H4z M8 9h8 M8 13h8"],["comments",l.cm,"M20 11.5a8 8 0 0 1-8 8 8 8 0 0 1-4-.9L3 21l1.5-5A8 8 0 1 1 20 11.5Z"],["media",l.files,"M4 5h16v14H4z M8 15l3-3 2 2 2-3 3 4"],["users",l.users,"M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M20 21v-2a4 4 0 0 0-3-3.9 M16 3.1a4 4 0 0 1 0 7.8"],["categories",l.cats,"M4 5h7v7H4z M14 5h6v7h-6z M4 15h7v5H4z M14 15h6v5h-6z"],["settings",l.settings,"M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.6 2.8-.2-.1a1.7 1.7 0 0 0-1.8.2l-.1.1h-3.2l-.1-.2a1.7 1.7 0 0 0-1.5-1l-.2.1-2.8-1.6.1-.2a1.7 1.7 0 0 0-.2-1.8l-.1-.1v-3.2l.2-.1a1.7 1.7 0 0 0 1-1.5l-.1-.2 1.6-2.8.2.1a1.7 1.7 0 0 0 1.8-.2l.1-.1h3.2l.1.2a1.7 1.7 0 0 0 1.5 1l.2-.1 2.8 1.6-.1.2a1.7 1.7 0 0 0 .2 1.8l.1.1v3.2z"],["ai",AI().tab,"M12 3v3 M12 18v3 M3 12h3 M18 12h3 M5.6 5.6l2.1 2.1 M16.3 16.3l2.1 2.1 M18.4 5.6l-2.1 2.1 M7.7 16.3l-2.1 2.1 M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z"]];
 const navButton=([key,label,path])=>`<button type="button" data-tab="${key}" class="admin-nav-item ${tab===key?"on":""}" ${tab===key?'aria-current="page"':""}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"></path></svg><span>${label}</span></button>`;
 const head=`<div class="top admin-top">${logo}<div class="acts">${profile?.avatar_path?`<img class="admin-avatar" src="${esc(pubUrl(profile.avatar_path))}" alt="">`:""}<span>${esc(name)} <span class="verified-badge">✓</span> <b>${l.admin}</b></span><button class="ib" id="lang">${lang==="ar"?"EN":"ع"}</button><a class="btn ghost" href="index.html">${l.exit}</a><button class="btn" id="logout">${l.out}</button></div></div>`;
 let body="";
 if(tab==="news")body=newsTab();
 if(tab==="comments")body=commentsTab();
 if(tab==="media")body=mediaTab();
 if(tab==="users")body=usersTab();
 if(tab==="categories")body=categoriesTab();
 if(tab==="settings")body=settingsTab();
 if(tab==="ai")body=aiTab();
 const moreLabel=lang==="ar"?"المزيد":"More",moreActive=items.slice(4).some(([key])=>tab===key);
 $("#ad").innerHTML=`<div class="admin-dashboard">${head}<div class="admin-layout"><aside class="admin-sidebar" aria-label="${l.panel}"><p>${l.panel}</p>${items.map(navButton).join("")}</aside><main class="admin-content">${stats}${body}</main></div><nav class="admin-bottom-nav" aria-label="${l.panel}">${items.slice(0,4).map(navButton).join("")}<div class="admin-more-wrap"><button type="button" class="admin-nav-item admin-more-button ${moreActive?"on":""}" data-admin-more aria-expanded="false" ${moreActive?'aria-current="page"':""}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></svg><span>${moreLabel}</span></button><div class="admin-more-menu" hidden>${items.slice(4).map(navButton).join("")}</div></div></nav></div>`;
 if(tab==="news")scheduleWatermarkPreview($("#news-form"));
}
function newsTab(){
 const l=L(),f=editing||{},extraImages=f.extra_images||[],videoPaths=f.video_paths||[],wm=lang==="ar"?{legend:"علامة الصورة",toggle:"إضافة شعار Z MEDIA على الصورة",position:"موضع الشعار",size:"حجم الشعار",opacity:"شفافية الشعار",preview:"معاينة الصورة",empty:"اختر صورة لمعاينتها.",cancel:"إلغاء الشعار"}:{legend:"Image watermark",toggle:"Add Z MEDIA logo to image",position:"Logo position",size:"Logo size",opacity:"Logo opacity",preview:"Image preview",empty:"Choose an image to preview.",cancel:"Cancel watermark"},watermarkEnabled=f.watermark_enabled??!editing,watermarkPosition=["bottom-right","bottom-left","top-right","top-left"].includes(f.watermark_position)?f.watermark_position:"bottom-right";
 const options=categories.map(c=>`<option value="${c.id}" ${f.category_id===c.id?"selected":""}>${esc(lang==="ar"?c.name_ar:c.name_en)}</option>`).join("");
 const positionOptions=[["bottom-right",lang==="ar"?"أسفل اليمين":"Bottom right"],["bottom-left",lang==="ar"?"أسفل اليسار":"Bottom left"],["top-right",lang==="ar"?"أعلى اليمين":"Top right"],["top-left",lang==="ar"?"أعلى اليسار":"Top left"]];
 const positionSelect=positionOptions.map(([value,label])=>`<option value="${value}" ${watermarkPosition===value?"selected":""}>${label}</option>`).join("");
 const watermarkSize=f.watermark_size||12,watermarkOpacity=f.watermark_opacity||70;
 const filePreview=(path,type)=>`<div class="media-preview">${type==="video"?`<video controls preload="none" src="${esc(pubUrl(path))}"></video>`:`<img src="${esc(pubUrl(path))}" alt="" loading="lazy">`}<a target="_blank" rel="noopener" href="${esc(pubUrl(path))}">${esc(path.split("/").pop())}</a></div>`;
 const watermarkControls=`<fieldset class="wm-controls"><legend>${wm.legend}</legend><label class="wm-enable"><input type="checkbox" name="watermark_enabled" ${watermarkEnabled?"checked":""}> ${wm.toggle}</label><div class="wm-control-grid"><label>${wm.position}<select name="watermark_position" ${watermarkEnabled?"":"disabled"}>${positionSelect}</select></label><label>${wm.size} <output data-watermark-size-output>${watermarkSize}%</output><input name="watermark_size" type="range" min="8" max="18" step="1" value="${watermarkSize}" ${watermarkEnabled?"":"disabled"}></label><label>${wm.opacity} <output data-watermark-opacity-output>${watermarkOpacity}%</output><input name="watermark_opacity" type="range" min="20" max="100" step="5" value="${watermarkOpacity}" ${watermarkEnabled?"":"disabled"}></label></div><div class="wm-preview-wrap"><b>${wm.preview}</b><canvas class="wm-preview-canvas" role="img" aria-label="${wm.preview}" data-watermark-preview hidden></canvas><p data-watermark-empty>${wm.empty}</p></div><button type="button" class="btn ghost wm-cancel" data-watermark-cancel ${watermarkEnabled?"":"disabled"}>${wm.cancel}</button></fieldset>`;
 return `<form class="fm" id="news-form"><input name="title" maxlength="240" required placeholder="${l.title}" value="${esc(f.title||"")}"><select name="category_id" required>${options}</select><input name="author_name" maxlength="120" placeholder="${l.au}" value="${esc(f.author_name||"")}"><input name="source" maxlength="240" placeholder="${l.source}" value="${esc(f.source||"")}"><textarea name="body" rows="7" required placeholder="${l.body}">${esc(f.body||"")}</textarea><label class="wm-file-picker"><span class="wm-file-picker-icon" aria-hidden="true">＋</span><span>${lang==="ar"?"إضافة صورة":"Add image"} · ${l.img}</span><input name="cover" type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif"></label><button type="button" class="btn ghost" data-clear-selected-cover hidden>${lang==="ar"?"إلغاء الصورة المحددة":"Cancel selected image"}</button>${f.image_path?`${filePreview(f.image_path,"image")}<button type="button" data-remove-cover="1">${l.detach}</button>`:""}${watermarkControls}<label class="wm-file-picker"><span class="wm-file-picker-icon" aria-hidden="true">＋</span><span>${lang==="ar"?"إضافة صور إضافية":"Add more images"} · ${l.extras}</span><input name="extras" type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" multiple></label>${extraImages.map(path=>`<div class="li">${filePreview(path,"image")}<button type="button" data-remove-media="extra" data-path="${encodeURIComponent(path)}">${l.detach}</button></div>`).join("")}<label>${l.videos}<input name="videos" type="file" accept="video/mp4,video/webm,video/quicktime" multiple></label>${videoPaths.map(path=>`<div class="li">${filePreview(path,"video")}<button type="button" data-remove-media="video" data-path="${encodeURIComponent(path)}">${l.detach}</button></div>`).join("")}<label>${l.submissionComment}<textarea name="submission_comment" rows="3" maxlength="300" placeholder="${l.submissionComment}">${esc(f.submission_comment||"")}</textarea></label><label><input name="is_breaking" type="checkbox" ${f.is_breaking?"checked":""}> ${l.br}</label><div class="acts"><button class="btn" type="submit" data-status="published">${l.save}</button><button class="btn ghost" type="submit" data-status="draft">${l.draft}</button>${editing?`<button class="btn ghost" type="button" id="new-news">${l.new}</button>`:""}</div></form>${articles.map(a=>`<div class="li"><span>${esc(a.title)} <small>· ${a.status==="draft"?l.draftLabel:l.published}</small></span><span><button data-edit="${a.id}">${l.edit}</button>${a.status==="draft"?`<button data-publish="${a.id}">${l.publish}</button>`:""}<button data-delete-news="${a.id}">${l.del}</button></span></div>`).join("")||`<p class="empty">${l.noNews}</p>`}`;
}
let watermarkLogoPromise,watermarkPreviewRevision=0,watermarkPreviewTimer;
const watermarkMessages=()=>lang==="ar"?{logo:"تعذر تحميل شعار HM.",decode:"تعذر قراءة الصورة.",dimensions:"أبعاد الصورة كبيرة جدًا لإضافة الشعار بأمان.",gif:"إضافة الشعار ستحوّل GIF إلى صورة ثابتة؛ أوقف الشعار للحفاظ على الحركة.",encode:"تعذر تجهيز الصورة النهائية."}:{logo:"Could not load the HM logo.",decode:"Could not read the image.",dimensions:"Image dimensions are too large to watermark safely.",gif:"Watermarking would flatten this GIF; turn off the watermark to preserve its animation.",encode:"Could not prepare the final image."};
function loadWatermarkLogo(){
 if(!watermarkLogoPromise)watermarkLogoPromise=new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=()=>reject(new Error(watermarkMessages().logo));image.src=new URL("hm-logo.svg",document.baseURI).href});
 return watermarkLogoPromise;
}
function imageFromBlob(blob){
 return new Promise((resolve,reject)=>{const url=URL.createObjectURL(blob),image=new Image();image.onload=()=>{URL.revokeObjectURL(url);resolve(image)};image.onerror=()=>{URL.revokeObjectURL(url);reject(new Error(watermarkMessages().decode))};image.src=url});
}
function watermarkOptions(form){
 return {enabled:form.elements.watermark_enabled.checked,position:form.elements.watermark_position.value,size:Math.min(18,Math.max(8,Number(form.elements.watermark_size.value)||12)),opacity:Math.min(100,Math.max(20,Number(form.elements.watermark_opacity.value)||70))};
}
async function drawWatermark(source,canvas,options){
 const width=source.naturalWidth,height=source.naturalHeight;
 if(!width||!height||width*height>40000000)throw new Error(watermarkMessages().dimensions);
 canvas.width=width;canvas.height=height;
 const context=canvas.getContext("2d");if(!context)throw new Error(watermarkMessages().encode);
 context.clearRect(0,0,width,height);context.drawImage(source,0,0,width,height);
 if(!options.enabled)return;
 const logoImage=await loadWatermarkLogo(),logoSize=Math.round(Math.min(width,height)*options.size/100),gap=Math.round(logoSize*.12),fontSize=Math.max(3,Math.round(logoSize*.32));
 context.save();context.globalAlpha=options.opacity/100;context.shadowColor="rgba(0,0,0,.8)";context.shadowBlur=Math.max(3,logoSize*.1);context.shadowOffsetY=Math.max(1,logoSize*.025);
 context.font=`700 ${fontSize}px "Space Grotesk",Arial,sans-serif`;const textWidth=context.measureText("Z MEDIA").width,totalWidth=logoSize+gap+textWidth,margin=Math.max(10,Math.round(logoSize*.18));
 const x=options.position.endsWith("left")?margin:width-totalWidth-margin,y=options.position.startsWith("top")?margin:height-logoSize-margin;
 context.drawImage(logoImage,x,y,logoSize,logoSize);context.textBaseline="middle";context.lineWidth=Math.max(2,fontSize*.12);context.strokeStyle="rgba(0,0,0,.55)";context.strokeText("Z MEDIA",x+logoSize+gap,y+logoSize/2);context.fillStyle="#fff";context.fillText("Z MEDIA",x+logoSize+gap,y+logoSize/2);context.restore();
}
async function watermarkSource(form){
 const selected=form.elements.cover.files?.[0];
 if(selected)return selected;
 const path=editing?.original_image_path||editing?.image_path;
 if(!path)return null;
 const response=await fetch(pubUrl(path));if(!response.ok)throw new Error(`Image preview failed (${response.status}).`);
 return response.blob();
}
async function renderWatermarkPreview(form){
 if(!form?.isConnected)return;
 const revision=++watermarkPreviewRevision,canvas=form.querySelector("[data-watermark-preview]"),empty=form.querySelector("[data-watermark-empty]");
 try{
  const blob=await watermarkSource(form);if(revision!==watermarkPreviewRevision||!form.isConnected)return;
  if(!blob){canvas.hidden=true;empty.hidden=false;return}
  if(watermarkOptions(form).enabled&&blob.type==="image/gif")throw new Error(watermarkMessages().gif);
  const source=await imageFromBlob(blob);if(revision!==watermarkPreviewRevision||!form.isConnected)return;
  await drawWatermark(source,canvas,watermarkOptions(form));if(revision!==watermarkPreviewRevision||!form.isConnected)return;
  canvas.hidden=false;empty.hidden=true;
 }catch(error){if(revision===watermarkPreviewRevision){canvas.hidden=true;empty.hidden=false;toast(error.message||L().media)}}
}
function scheduleWatermarkPreview(form){
 if(!form)return;clearTimeout(watermarkPreviewTimer);watermarkPreviewTimer=setTimeout(()=>renderWatermarkPreview(form),90);
}
async function watermarkBlob(file,options){
 if(file.type==="image/gif")throw new Error(watermarkMessages().gif);
 const source=await imageFromBlob(file),canvas=document.createElement("canvas");
 await drawWatermark(source,canvas,options);
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/webp",.94));
 if(!blob)throw new Error(watermarkMessages().encode);
 return blob;
}
function commentsTab(){
 const l=L();return `<form class="fm" id="admin-comment-form"><h3>${l.adminComment}</h3><select name="article_id" required>${articles.map(article=>`<option value="${article.id}">${esc(article.title)}</option>`).join("")}</select><textarea name="content" rows="3" maxlength="300" required placeholder="${l.commentPlaceholder}"></textarea><button class="btn" type="submit">${l.add}</button></form>`+(comments.map(c=>{const a=articles.find(x=>x.id===c.article_id),u=users.find(x=>x.user_id===c.author_id),parent=c.parent_id?comments.find(x=>x.id===c.parent_id):null;return `<div class="li"><span>${parent?"↳ ":""}<b>${esc(u?.display_name||"User")}</b>: ${esc(c.content)}<small> · ${esc(a?.title||"")}</small>${parent?`<small> · ${lang==="ar"?"رد على":"Reply to"} ${esc(users.find(x=>x.user_id===parent.author_id)?.display_name||"comment")}</small>`:""}</span><form class="admin-reply-form" data-reply-form="${c.id}" hidden><textarea name="content" rows="2" maxlength="300" required placeholder="${l.commentPlaceholder}"></textarea><button class="btn" type="submit">${lang==="ar"?"إرسال الرد":"Send reply"}</button></form><span class="ai-actions"><button type="button" data-reply-comment="${c.id}">${lang==="ar"?"رد":"Reply"}</button>${aiData?.settings?.allow_ai_replies&&aiData.settings.agent_id?`<button type="button" data-ai-reply-comment="${c.id}" data-agent-id="${aiData.settings.agent_id}">${lang==="ar"?"رد AI":"AI reply"}</button>`:""}<button data-pin-comment="${c.id}">${c.is_featured?"★":"☆"} ${l.verified}</button><button data-delete-comment="${c.id}">${l.del}</button></span></div>`}).join("")||`<p class="empty">${l.noCm}</p>`);
}
function usersTab(){
 const l=L();return `<p class="admin-limit">${l.adminLimit} (${users.filter(u=>u.is_admin).length}/3)</p>`+users.map(u=>`<div class="li user-row">${u.avatar_path?`<img class="admin-avatar" src="${esc(pubUrl(u.avatar_path))}" alt="" loading="lazy">`:`<span class="admin-avatar admin-avatar-fallback">${esc((u.display_name||"U").charAt(0).toUpperCase())}</span>`}<span><b>${esc(u.display_name||"User")}</b> ${u.is_admin?`<span class="verified-badge">✓</span> <b>${l.admin}</b>`:""}<br><small>${esc(u.email||u.phone||"")} · ${new Date(u.created_at).toLocaleDateString(lang==="ar"?"ar":"en")} · ${u.is_blocked?l.blocked:l.active}</small></span><div class="user-actions"><button type="button" data-toggle-admin="${u.user_id}" data-is-admin="${u.is_admin}">${u.is_admin?l.removeAdmin:l.makeAdmin}</button><button type="button" data-block-user="${u.user_id}" data-blocked="${u.is_blocked}" ${u.user_id===adminUser.id&&!u.is_blocked?"disabled":""}>${u.is_blocked?l.unblock:l.block}</button></div></div>`).join("")||`<p class="empty">${l.nB}</p>`;
}
function settingsTab(){
 const l=L();return `<form class="fm" id="site-settings-form"><h3>${l.profileSettings}</h3><input name="display_name" maxlength="80" required value="${esc(profile?.display_name||"")}"><label class="wm-file-picker"><span class="wm-file-picker-icon" aria-hidden="true">＋</span><span>${lang==="ar"?"تغيير الصورة الشخصية":"Change profile image"}</span><input name="avatar" type="file" accept="image/png,image/jpeg,image/webp,image/gif"></label><img class="admin-avatar" data-admin-avatar-preview data-existing-src="${profile?.avatar_path?esc(pubUrl(profile.avatar_path)):""}" ${profile?.avatar_path?`src="${esc(pubUrl(profile.avatar_path))}"`:"hidden"} alt="" loading="lazy"><button class="btn ghost" type="button" data-clear-avatar hidden>${lang==="ar"?"إلغاء الصورة المحددة":"Cancel selected image"}</button><h3>${l.theme}</h3><select name="theme"><option value="red" ${settings.theme==="red"?"selected":""}>${lang==="ar"?"أسود وأحمر":"Black & red"}</option><option value="gold" ${settings.theme==="gold"?"selected":""}>${lang==="ar"?"أسود وذهبي":"Black & gold"}</option><option value="blue" ${settings.theme==="blue"?"selected":""}>${lang==="ar"?"أسود وأزرق":"Black & blue"}</option><option value="purple" ${settings.theme==="purple"?"selected":""}>${lang==="ar"?"بنفسجي داكن":"Dark purple"}</option><option value="light" ${settings.theme==="light"?"selected":""}>${lang==="ar"?"فاتح":"Light"}</option></select><div class="settings-colors"><label>${l.primary}<input name="primary_color" type="color" value="${esc(settings.primary_color)}"></label><label>${l.secondary}<input name="secondary_color" type="color" value="${esc(settings.secondary_color)}"></label></div><label>${l.legalVersion}<input name="legal_version" maxlength="40" required value="${esc(settings.legal_version||"1.0")}"></label><button class="btn" type="submit">${l.saveSettings}</button></form>`;
}
async function aiRequest(action,data={}){
 const {data:result,error}=await sb.functions.invoke("ai-publisher",{body:{action,...data}});
 if(error){
  let message=error.message||"AI Publisher request failed.";
  if(error.context?.json){try{const detail=await error.context.json();message=detail.error||message}catch{}}
  throw new Error(message);
 }
 if(result?.error)throw new Error(result.error);
 return result;
}
async function loadAIDashboard(){
 aiData=await aiRequest("dashboard");
}
function aiTopicLines(){
 return (aiData?.topics||[]).map(topic=>[
  topic.slug,topic.name_ar,topic.name_en,topic.is_sensitive?"true":"false",topic.is_enabled?"true":"false"
 ].join("|")).join("\n");
}
function aiFeedLines(){
 return (aiData?.feeds||[]).map(feed=>[
  feed.name,feed.feed_url,feed.topic_slug||"",feed.is_enabled?"true":"false"
 ].join("|")).join("\n");
}
function aiTab(){
 const t=AI(),data=aiData||{},s=data.settings||{},providers=data.providers||[],agents=data.agents||[],topics=data.topics||[],posts=data.posts||[],logs=data.logs||[];
 const providerOptions=providers.map(provider=>`<option value="${provider.id}" ${aiEditingProvider?.id===provider.id?"selected":""}>${esc(provider.name)} · ${esc(provider.model_id)}</option>`).join("");
 const agentOptions=agents.map(agent=>`<option value="${agent.id}">${esc(agent.display_name)}${agent.is_active?"":" · inactive"}</option>`).join("");
 const dayValues=Array.isArray(s.days_of_week)?s.days_of_week.join(","):"1,2,3,4,5,6,7";
 const times=Array.isArray(s.publish_times)?s.publish_times.join(", "):"09:00";
 const topicOptions=topics.filter(topic=>topic.is_enabled).map(topic=>`<option value="${esc(topic.slug)}">${esc(lang==="ar"?topic.name_ar:topic.name_en)}</option>`).join("");
 const statusLabel=value=>({
  queued:lang==="ar"?"بالانتظار":"Queued",review:lang==="ar"?"بانتظار المراجعة":"Needs review",
  scheduled:lang==="ar"?"مجدول":"Scheduled",publishing:lang==="ar"?"قيد النشر":"Publishing",
  published:lang==="ar"?"منشور":"Published",failed:lang==="ar"?"فشل":"Failed",
  cancelled:lang==="ar"?"ملغى":"Cancelled"
 }[value]||value);
 const postRows=posts.map(post=>`<article class="ai-post"><div class="ai-post-head"><b>${esc(post.title||post.topic)}</b><span class="ai-status ${esc(post.status)}">${statusLabel(post.status)}</span></div><p>${esc(post.topic)} · ${post.publish_at?new Date(post.publish_at).toLocaleString(lang==="ar"?"ar":"en"):""}</p>${post.last_error?`<p class="ai-error">${esc(post.last_error)}</p>`:""}${aiEditingPost===post.id?`<form class="ai-post-edit" data-ai-post-edit="${post.id}"><input name="title" maxlength="240" required value="${esc(post.title||"")}"><textarea name="body" rows="5" maxlength="5000" required>${esc(post.body||"")}</textarea><button class="btn" type="submit">${t.save}</button><button class="btn ghost" type="button" data-ai-edit-cancel>${t.cancel}</button></form>`:`<div class="ai-actions">${["review","scheduled","queued","failed"].includes(post.status)?`<button type="button" data-ai-approve="${post.id}">${t.approve}</button>`:""}<button type="button" data-ai-edit="${post.id}">${t.edit}</button>${post.status!=="published"?`<button type="button" data-ai-cancel="${post.id}">${t.cancel}</button>`:""}<button type="button" data-ai-delete="${post.id}">${t.delete}</button></div>`}</article>`).join("")||`<p class="empty">${t.noAI}</p>`;
 const messages=aiChatMessages.map(message=>`<div class="ai-chat-message ${message.role}">${esc(message.text)}</div>${message.result?`<pre class="ai-chat-result">${esc(JSON.stringify(message.result,null,2))}</pre>`:""}`).join("");
 const pending=aiPendingPlan?`<div class="ai-pending"><b>${esc(aiPendingPlan.summary)}</b><div class="ai-actions"><button type="button" class="btn" data-ai-confirm>${t.confirm}</button><button type="button" class="btn ghost" data-ai-cancel-plan>${t.cancel}</button></div></div>`:"";
 return `<section class="ai-dashboard"><div class="ai-stats"><div class="stat"><b>${posts.filter(post=>post.status==="published").length}</b><span>${lang==="ar"?"منشور":"Published"}</span></div><div class="stat"><b>${posts.filter(post=>post.status==="scheduled").length}</b><span>${lang==="ar"?"مجدول":"Scheduled"}</span></div><div class="stat"><b>${posts.filter(post=>post.status==="review").length}</b><span>${lang==="ar"?"مراجعة":"Review"}</span></div><div class="stat"><b>${posts.filter(post=>post.status==="failed").length}</b><span>${lang==="ar"?"فشل":"Failed"}</span></div></div>
 <div class="ai-grid">
 <section class="ai-card"><h2>${t.providers}</h2><form class="fm" id="ai-provider-form"><input type="hidden" name="id" value="${esc(aiEditingProvider?.id||"")}"><input name="name" maxlength="80" required placeholder="${t.providerName}" value="${esc(aiEditingProvider?.name||"")}"><select name="provider" required><option value="openai" ${aiEditingProvider?.provider==="openai"?"selected":""}>OpenAI</option><option value="anthropic" ${aiEditingProvider?.provider==="anthropic"?"selected":""}>Anthropic</option><option value="openai-compatible" ${!aiEditingProvider||aiEditingProvider.provider==="openai-compatible"?"selected":""}>OpenAI-compatible</option></select><input name="api_endpoint" type="url" required placeholder="${t.endpoint}" value="${esc(aiEditingProvider?.api_endpoint||"")}"><input name="model_id" maxlength="160" required placeholder="${t.modelId}" value="${esc(aiEditingProvider?.model_id||"")}"><input name="api_key" type="password" autocomplete="new-password" placeholder="${aiEditingProvider?.has_api_key?lang==="ar"?"اتركه فارغًا للإبقاء على المفتاح":"Leave blank to keep saved key":t.apiKey}"><label><input name="is_enabled" type="checkbox" ${aiEditingProvider?.is_enabled!==false?"checked":""}> ${t.enabled}</label><div class="ai-actions"><button class="btn" type="submit">${t.save}</button><button class="btn ghost" type="button" data-ai-test-provider>${t.test}</button><button class="btn ghost" type="button" data-ai-provider-clear>${lang==="ar"?"نموذج جديد":"New"}</button></div></form>${providers.map(provider=>`<div class="ai-list-row"><span><b>${esc(provider.name)}</b><small>${esc(provider.provider)} · ${esc(provider.model_id)} · ${provider.has_api_key?"🔒":"⚠"}</small></span><span class="ai-actions"><button type="button" data-ai-provider-edit="${provider.id}">${t.edit}</button><button type="button" data-ai-provider-delete="${provider.id}">${t.delete}</button></span></div>`).join("")||`<p class="empty">${t.noAI}</p>`}</section>
 <section class="ai-card"><h2>${t.agents}</h2><form class="fm" id="ai-agent-form"><input type="hidden" name="id" value="${esc(aiEditingAgent?.id||"")}"><input name="display_name" maxlength="80" required placeholder="${t.agentName}" value="${esc(aiEditingAgent?.display_name||"")}"><textarea name="biography" maxlength="500" rows="2" placeholder="${t.bio}">${esc(aiEditingAgent?.biography||"")}</textarea><select name="provider_id"><option value="">${lang==="ar"?"اختر نموذجًا":"Choose model"}</option>${providers.map(provider=>`<option value="${provider.id}" ${aiEditingAgent?.provider_id===provider.id?"selected":""}>${esc(provider.name)}</option>`).join("")}</select><label>${t.avatar}<input type="file" name="avatar" accept="image/jpeg,image/png,image/webp,image/gif"></label><img class="admin-avatar" data-admin-avatar-preview data-existing-src="${aiEditingAgent?.avatar_path?esc(pubUrl(aiEditingAgent.avatar_path)):""}" ${aiEditingAgent?.avatar_path?`src="${esc(pubUrl(aiEditingAgent.avatar_path))}"`:"hidden"} alt=""><label><input type="checkbox" name="is_verified" ${aiEditingAgent?.is_verified!==false?"checked":""}> ${t.verified}</label><label><input type="checkbox" name="is_active" ${aiEditingAgent?.is_active!==false?"checked":""}> ${t.active}</label><label><input type="checkbox" name="allow_comment_replies" ${aiEditingAgent?.allow_comment_replies?"checked":""}> ${t.allowReplies}</label><div class="ai-actions"><button class="btn" type="submit">${t.save}</button><button class="btn ghost" type="button" data-ai-agent-clear>${lang==="ar"?"حساب جديد":"New"}</button></div></form>${agents.map(agent=>`<div class="ai-list-row"><span><b>${esc(agent.display_name)} ${agent.is_verified?'<span class="verified-badge">✓</span>':""}</b><small>${agent.is_active?t.active:lang==="ar"?"معطّل":"Disabled"} · ${esc(providers.find(provider=>provider.id===agent.provider_id)?.name||"No provider")}</small></span><button type="button" data-ai-agent-edit="${agent.id}">${t.edit}</button></div>`).join("")||`<p class="empty">${t.noAI}</p>`}</section>
 <section class="ai-card"><h2>${t.settings}</h2><form class="fm" id="ai-settings-form"><label><input type="checkbox" name="auto_enabled" ${s.auto_enabled?"checked":""}> ${t.automatic}</label><label><input type="checkbox" name="require_review" ${s.require_review!==false?"checked":""}> ${t.review}</label><label><input type="checkbox" name="allow_ai_replies" ${s.allow_ai_replies?"checked":""}> ${t.aiReplies}</label><label>${t.dailyLimit}<input name="daily_limit" type="number" min="1" max="30" value="${Number(s.daily_limit)||3}"></label><label>${t.timezone}<input name="timezone" maxlength="80" value="${esc(s.timezone||"UTC")}"></label><label>${t.days}<input name="days_of_week" value="${esc(dayValues)}"></label><label>${t.times}<input name="publish_times" value="${esc(times)}"></label><label>${t.agent}<select name="agent_id"><option value="">${lang==="ar"?"اختر الحساب":"Choose account"}</option>${agents.filter(agent=>agent.is_active).map(agent=>`<option value="${agent.id}" ${s.agent_id===agent.id?"selected":""}>${esc(agent.display_name)}</option>`).join("")}</select></label><label>${t.language}<select name="language"><option value="ar" ${s.language!=="en"?"selected":""}>العربية</option><option value="en" ${s.language==="en"?"selected":""}>English</option></select></label><label>${t.style}<input name="writing_style" maxlength="160" value="${esc(s.writing_style||"professional news")}"></label><label>${t.length}<input name="max_length" type="number" min="100" max="5000" value="${Number(s.max_length)||1200}"></label><label>${t.topics}<textarea name="topics" rows="8">${esc(aiTopicLines())}</textarea></label><label>${t.feeds}<textarea name="feeds" rows="6">${esc(aiFeedLines())}</textarea></label><button class="btn" type="submit">${t.saveSettings}</button></form></section>
 <section class="ai-card"><h2>${t.manual}</h2><form class="fm" id="ai-generate-form"><select name="topic_slug"><option value="">${lang==="ar"?"موضوع مخصص":"Custom topic"}</option>${topicOptions}</select><input name="topic" maxlength="120" required placeholder="${t.topic}"><select name="agent_id" required><option value="">${lang==="ar"?"اختر حساب النشر":"Choose account"}</option>${agents.filter(agent=>agent.is_active).map(agent=>`<option value="${agent.id}">${esc(agent.display_name)}</option>`).join("")}</select><label>${t.schedule}<input name="publish_at" type="datetime-local"></label><label><input type="checkbox" name="require_review" checked> ${t.review}</label><button class="btn" type="submit">${t.generate}</button></form></section>
 <section class="ai-card ai-chat"><h2>${t.chat}</h2><div class="ai-chat-history">${messages||`<p class="empty">${lang==="ar"?"الأوامر الحساسة تتطلب تأكيدًا قبل التنفيذ.":"Sensitive commands require confirmation before execution."}</p>`}${pending}</div><form class="ai-chat-form" id="ai-chat-form"><textarea name="command" rows="3" maxlength="2000" required placeholder="${t.chatPlaceholder}"></textarea><button class="btn" type="submit">${t.send}</button></form></section>
 <section class="ai-card ai-posts"><h2>${t.posts}</h2>${postRows}</section>
 <section class="ai-card"><h2>${t.run}</h2><p>${data.scheduler?`${esc(statusLabel(data.scheduler.status))} · ${new Date(data.scheduler.started_at).toLocaleString(lang==="ar"?"ar":"en")}`:t.noAI}</p>${data.scheduler?.error_message?`<p class="ai-error">${esc(data.scheduler.error_message)}</p>`:""}<h3>${t.logs}</h3>${logs.map(log=>`<div class="ai-list-row"><span><b>${esc(log.task_type)} · ${esc(log.status)}</b><small>${esc(log.input_summary||log.output_summary||log.error_message||"")} · ${new Date(log.created_at).toLocaleString(lang==="ar"?"ar":"en")}</small></span></div>`).join("")||`<p class="empty">${t.noAI}</p>`}</section>
 </div></section>`;
}
function categoriesTab(){
 const l=L();return `<form class="fm" id="category-form"><input name="name_ar" maxlength="80" placeholder="${l.name} (عربي)" required><input name="name_en" maxlength="80" placeholder="${l.name} (English)" required><button class="btn">${l.add}</button></form>`+categories.map(c=>`<div class="li"><span>${esc(c.name_ar)} · ${esc(c.name_en)}</span><button data-delete-category="${c.id}">${l.del}</button></div>`).join("");
}
function mediaTab(){
 const l=L(),attached=new Map();
 articles.forEach(article=>{
  [article.image_path,article.original_image_path,...(article.extra_images||[]),...(article.video_paths||[])].filter(Boolean).forEach(path=>attached.set(path,article));
 });
 const files=mediaFiles;
 if(!files.length)return `<p class="empty">${l.noFiles}</p>`;
 return `<div class="media-grid">${files.map(file=>{const article=attached.get(file.path),type=file.contentType?.startsWith("video/")||/\.(mp4|webm|mov)$/i.test(file.path)?"video":"image";return `<article class="media-card"><div class="media-preview">${type==="video"?`<video controls preload="none" src="${esc(pubUrl(file.path))}"></video>`:`<a target="_blank" rel="noopener" href="${esc(pubUrl(file.path))}"><img src="${esc(pubUrl(file.path))}" alt="" loading="lazy"></a>`}</div><b>${esc(file.name)}</b>${article?`<button type="button" data-edit="${article.id}">${esc(article.title)}</button>`:`<small>${l.unassigned}</small><button type="button" data-delete-file="${encodeURIComponent(file.path)}">${l.del}</button>`}</article>`}).join("")}</div>`;
}
async function loadMediaFiles(){
 const files=[];
 const visit=async folder=>{
  let offset=0;
  while(true){
   const {data,error}=await sb.storage.from("wm-media").list(folder,{limit:1000,offset,sortBy:{column:"name",order:"asc"}});
   if(error)throw error;
   for(const item of data||[]){
    const path=`${folder}/${item.name}`;
    if(item.id===null)await visit(path);
    else files.push({path,name:item.name,contentType:item.metadata?.mimetype||""});
   }
   if((data||[]).length<1000)break;
   offset+=data.length;
  }
 };
 try{await visit("news");mediaFiles=files;return true}catch(error){toast(error.message);return false}
}
async function upload(file,path){
 const allowed=/^image\/(jpeg|png|webp|gif|avif)$/.test(file.type)||/^video\/(mp4|webm|quicktime)$/.test(file.type);
 if(!allowed||file.size>100*1024*1024)throw new Error(L().media);
 const prepared=file.type.startsWith("image/")?await window.wmOptimizeImage(file):file;
 const safeName=prepared.name.replace(/[^a-zA-Z0-9._-]/g,"_"),full=`news/${path}/${crypto.randomUUID()}-${safeName}`;
 await window.wmUploadFile(sb,prepared,full,{supabaseUrl:SUPABASE_URL,publishableKey:SUPABASE_KEY});
 return full;
}
async function saveNews(form,status){
 if(busy)return;busy=true;const values=new FormData(form),title=String(values.get("title")||"").trim(),body=String(values.get("body")||"").trim();
 if(!title||!body){busy=false;toast(L().need);return}
 const submissionComment=String(values.get("submission_comment")||"").trim();
 if(submissionComment.length>300){busy=false;toast(L().commentTooLong);return}
 const staged=[];
 try{
 const old=editing||{},uploadStaged=async(file,folder)=>{const path=await upload(file,folder);staged.push(path);return path},uploadFiles=async(files,folder)=>{const results=[];for(const file of files)results.push(await uploadStaged(file,folder));return results},cover=values.get("cover"),watermark=watermarkOptions(form),oldWatermark={enabled:Boolean(old.watermark_enabled),position:old.watermark_position||"bottom-right",size:Number(old.watermark_size)||12,opacity:Number(old.watermark_opacity)||70},watermarkChanged=watermark.enabled!==oldWatermark.enabled||watermark.position!==oldWatermark.position||watermark.size!==oldWatermark.size||watermark.opacity!==oldWatermark.opacity;
  let original_image_path=old.original_image_path||null,image_path=old.image_path||null;
  if(cover?.size){
   original_image_path=await uploadStaged(cover,"originals");
   if(watermark.enabled){
    const blob=await watermarkBlob(cover,watermark),extension=blob.type==="image/webp"?"webp":"png",processed=new File([blob],`z-media-${crypto.randomUUID()}.${extension}`,{type:blob.type});
    image_path=await uploadStaged(processed,"covers");
   }else image_path=original_image_path;
  }else if(image_path&&watermarkChanged){
   const sourcePath=original_image_path||image_path,response=await fetch(pubUrl(sourcePath));if(!response.ok)throw new Error(`Could not load original image (${response.status}).`);
   const blob=await response.blob();if(!blob.size||blob.size>100*1024*1024)throw new Error(L().media);
   const sourceFile=new File([blob],sourcePath.split("/").pop()||"source-image",{type:blob.type||"image/jpeg"});
   if(!original_image_path)original_image_path=await uploadStaged(sourceFile,"originals");
   if(watermark.enabled){
    const processedBlob=await watermarkBlob(sourceFile,watermark),extension=processedBlob.type==="image/webp"?"webp":"png",processed=new File([processedBlob],`z-media-${crypto.randomUUID()}.${extension}`,{type:processedBlob.type});
    image_path=await uploadStaged(processed,"covers");
   }else image_path=original_image_path;
  }
  const extraFiles=Array.from(form.elements.extras.files),videoFiles=Array.from(form.elements.videos.files);
  const extra_images=[...(old.extra_images||[]),...await uploadFiles(extraFiles,"images")];
  const video_paths=[...(old.video_paths||[]),...await uploadFiles(videoFiles,"videos")];
  const record={title,body,category_id:Number(values.get("category_id")),author_id:adminUser.id,author_name:String(values.get("author_name")||"").trim()||profile.display_name,source:String(values.get("source")||"").trim(),image_path,original_image_path,watermark_enabled:watermark.enabled,watermark_position:watermark.position,watermark_size:watermark.size,watermark_opacity:watermark.opacity,extra_images,video_paths,is_breaking:values.get("is_breaking")==="on",status,published_at:status==="published"?(old.published_at||new Date().toISOString()):null};
  const query=editing?sb.from("wm_news_articles").update(record).eq("id",editing.id):sb.from("wm_news_articles").insert(record);
  const result=await query.select("id,submission_comment_id").single();
  if(result.error)throw result.error;
  staged.length=0;
  const savedArticle={...record,...result.data};
  try{
   const commentId=await saveSubmissionComment(savedArticle.id,savedArticle.submission_comment_id,submissionComment);
   savedArticle.submission_comment_id=commentId;
  }catch(error){
   editing={...savedArticle,submission_comment:submissionComment};await refreshData();render();toast(`${L().saved}: ${error.message}`);return;
  }
  const stale=[old.image_path,old.original_image_path,...(old.extra_images||[]).filter(path=>!extra_images.includes(path)),...(old.video_paths||[]).filter(path=>!video_paths.includes(path))]
   .filter(path=>path&&![image_path,original_image_path,...extra_images,...video_paths].includes(path));
  let cleanupError=null;
  if(stale.length){const cleanup=await sb.storage.from("wm-media").remove([...new Set(stale)]);cleanupError=cleanup.error}
  editing=null;await refreshData();render();toast(cleanupError?`${L().saved}: ${cleanupError.message}`:L().saved);
 }catch(error){let message=error.message||L().media;if(staged.length){const cleanup=await sb.storage.from("wm-media").remove(staged);if(cleanup.error)message+=` (${cleanup.error.message})`}toast(message)}finally{busy=false}
}
async function saveSubmissionComment(articleId,existingId,content){
 if(!content){
  if(existingId){const {error}=await sb.from("wm_news_comments").delete().eq("id",existingId);if(error)throw error}
  return null;
 }
 let commentId=existingId,newComment=false;
 if(commentId){
  const {data,error}=await sb.from("wm_news_comments").update({content}).eq("id",commentId).select("id").maybeSingle();
  if(error)throw error;
  if(!data)commentId=null;
 }
 if(!commentId){
  const {data,error}=await sb.from("wm_news_comments").insert({article_id:articleId,author_id:adminUser.id,content}).select("id").single();
  if(error)throw error;
  commentId=data.id;newComment=true;
 }
 if(commentId!==existingId){
  const {error}=await sb.from("wm_news_articles").update({submission_comment_id:commentId}).eq("id",articleId);
  if(error){
   if(newComment){const cleanup=await sb.from("wm_news_comments").delete().eq("id",commentId);if(cleanup.error)throw new Error(`${error.message} (${cleanup.error.message})`)}
   throw error;
  }
 }
 return commentId;
}
$("#ad").addEventListener("submit",async e=>{
 if(e.target.id==="login-form"){e.preventDefault();const fd=new FormData(e.target),{error}=await sb.auth.signInWithPassword({email:String(fd.get("email")).trim(),password:String(fd.get("password"))});if(error)toast(adminAuthErrorText(error));return}
 if(e.target.id==="news-form"){e.preventDefault();await saveNews(e.target,e.submitter?.dataset.status||"published");return}
 if(e.target.id==="admin-comment-form"){
  e.preventDefault();const fd=new FormData(e.target),content=String(fd.get("content")||"").trim(),article_id=String(fd.get("article_id")||"");
  if(!content||content.length>300){toast(L().commentTooLong);return}
  const {error}=await sb.from("wm_news_comments").insert({article_id,author_id:adminUser.id,content});
  if(error)toast(error.message);else{await refreshData();render();toast(L().saved)}return;
 }
 if(e.target.matches("[data-reply-form]")){
  e.preventDefault();const parent=comments.find(comment=>comment.id===e.target.dataset.replyForm),content=String(new FormData(e.target).get("content")||"").trim();
  if(!parent||!content||content.length>300){toast(L().commentTooLong);return}
  const {error}=await sb.from("wm_news_comments").insert({article_id:parent.article_id,parent_id:parent.id,author_id:adminUser.id,content});
  if(error)toast(error.message);else{await refreshData();render();toast(L().saved)}return;
 }
 if(e.target.id==="ai-provider-form"){
  e.preventDefault();const fd=new FormData(e.target),payload=Object.fromEntries(fd.entries());payload.is_enabled=fd.has("is_enabled");
  try{await aiRequest("save-provider",payload);aiEditingProvider=null;await loadAIDashboard();render();toast(AI().success)}catch(error){toast(error.message)}return;
 }
 if(e.target.id==="ai-agent-form"){
  e.preventDefault();const fd=new FormData(e.target),payload=Object.fromEntries(fd.entries()),file=fd.get("avatar"),priorPath=aiEditingAgent?.avatar_path||null;let uploaded=null;
  let saved=false;
  delete payload.avatar;
  payload.is_verified=fd.has("is_verified");payload.is_active=fd.has("is_active");payload.allow_comment_replies=fd.has("allow_comment_replies");payload.avatar_path=priorPath;
  try{
   if(file?.size){
    if(!/^image\/(jpeg|png|webp|gif)$/.test(file.type)||file.size>5*1024*1024)throw new Error(L().media);
    const extension={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/gif":"gif"}[file.type];
    const prepared=await window.wmOptimizeImage(file),preparedExtension=prepared.type==="image/webp"?"webp":extension;
    uploaded=`ai-avatars/${crypto.randomUUID()}.${preparedExtension}`;
    await window.wmUploadFile(sb,prepared,uploaded,{supabaseUrl:SUPABASE_URL,publishableKey:SUPABASE_KEY});
    payload.avatar_path=uploaded;
   }
   await aiRequest("save-agent",payload);
   saved=true;
   if(priorPath&&uploaded&&priorPath!==uploaded){const cleanup=await sb.storage.from("wm-media").remove([priorPath]);if(cleanup.error)toast(`${AI().success}: ${cleanup.error.message}`)}
   aiEditingAgent=null;await loadAIDashboard();render();toast(AI().success);
  }catch(error){let message=error.message;if(uploaded&&!saved){const cleanup=await sb.storage.from("wm-media").remove([uploaded]);if(cleanup.error)message+=` (${cleanup.error.message})`}toast(message)}return;
 }
 if(e.target.id==="ai-settings-form"){
  e.preventDefault();const fd=new FormData(e.target),parseRows=(text)=>String(text||"").split(/\r?\n/).map(line=>line.trim()).filter(Boolean).map(line=>line.split("|").map(value=>value.trim()));
  const topicRows=parseRows(fd.get("topics")).map(([slug,name_ar,name_en,sensitive,enabled])=>({slug,name_ar,name_en,is_sensitive:sensitive==="true",is_enabled:enabled!=="false"}));
  const feedRows=parseRows(fd.get("feeds")).map(([name,feed_url,topic_slug,enabled])=>({name,feed_url,topic_slug:topic_slug||null,is_enabled:enabled!=="false"}));
  const times=String(fd.get("publish_times")||"").split(",").map(value=>value.trim()).filter(Boolean);
  const days=String(fd.get("days_of_week")||"").split(",").map(value=>Number(value.trim())).filter(Number.isInteger);
  const settingsPayload={auto_enabled:fd.has("auto_enabled"),require_review:fd.has("require_review"),allow_ai_replies:fd.has("allow_ai_replies"),daily_limit:Number(fd.get("daily_limit")),timezone:String(fd.get("timezone")||"UTC"),days_of_week:days,publish_times:times,enabled_topic_slugs:topicRows.filter(topic=>topic.is_enabled).map(topic=>topic.slug),language:String(fd.get("language")),writing_style:String(fd.get("writing_style")||""),max_length:Number(fd.get("max_length")),agent_id:String(fd.get("agent_id")||"")||null};
  try{await aiRequest("save-dashboard",{settings:settingsPayload,topics:topicRows,feeds:feedRows});await loadAIDashboard();render();toast(AI().success)}catch(error){toast(error.message)}return;
 }
 if(e.target.id==="ai-generate-form"){
  e.preventDefault();const fd=new FormData(e.target),publishAt=String(fd.get("publish_at")||"");
  try{
   const result=await aiRequest("generate-post",{topic:String(fd.get("topic")||""),topic_slug:String(fd.get("topic_slug")||"")||null,agent_id:String(fd.get("agent_id")||""),publish_at:publishAt?new Date(publishAt).toISOString():null,require_review:fd.has("require_review")});
   aiChatMessages.push({role:"assistant",text:`${AI().success}: ${result.post?.title||result.post?.status||""}`});await loadAIDashboard();await refreshData();render();toast(AI().success);
  }catch(error){toast(error.message)}return;
 }
 if(e.target.matches("[data-ai-post-edit]")){
  e.preventDefault();const fd=new FormData(e.target);
  try{await aiRequest("edit-post",{id:e.target.dataset.aiPostEdit,title:String(fd.get("title")||""),body:String(fd.get("body")||"")});aiEditingPost=null;await loadAIDashboard();await refreshData();render();toast(AI().success)}catch(error){toast(error.message)}return;
 }
 if(e.target.id==="ai-chat-form"){
  e.preventDefault();const fd=new FormData(e.target),command=String(fd.get("command")||"").trim();if(!command)return;
  aiChatMessages.push({role:"user",text:command});e.target.reset();render();
  try{
   const {plan}=await aiRequest("chat-plan",{command});
   aiChatMessages.push({role:"assistant",text:plan.summary,result:plan.result||null});
   aiPendingPlan=plan.command_id&&plan.needs_confirmation?plan:null;render();
  }catch(error){aiChatMessages.push({role:"assistant",text:error.message});render();toast(error.message)}return;
 }
 if(e.target.id==="site-settings-form"){
  e.preventDefault();if(busy)return;busy=true;const fd=new FormData(e.target),display_name=String(fd.get("display_name")||"").trim(),file=fd.get("avatar"),previousAvatar=profile?.avatar_path||null;let avatar_path=previousAvatar,uploaded=null,adminSaved=false,profileSaved=false,settingsSaved=false;
  try{
   const legal_version=String(fd.get("legal_version")||"").trim();
   if(!display_name||display_name.length>80||!legal_version||legal_version.length>40)throw new Error(L().need);
   if(file?.size){
    if(!/^image\/(jpeg|png|webp|gif)$/.test(file.type)||file.size>5*1024*1024)throw new Error(L().media);
    const extension={"image/jpeg":"jpg","image/png":"png","image/webp":"webp","image/gif":"gif"}[file.type];
    const prepared=await window.wmOptimizeImage(file),preparedExtension=prepared.type==="image/webp"?"webp":extension;
    avatar_path=`avatars/${adminUser.id}/${crypto.randomUUID()}.${preparedExtension}`;
    await window.wmUploadFile(sb,prepared,avatar_path,{supabaseUrl:SUPABASE_URL,publishableKey:SUPABASE_KEY});uploaded=avatar_path;
   }
   const adminUpdate=await sb.from("wm_admins").update({display_name,avatar_path}).eq("user_id",adminUser.id).select("user_id").single();
   if(adminUpdate.error)throw adminUpdate.error;
   adminSaved=true;
   const profileUpdate=await sb.from("wm_profiles").update({display_name,avatar_path}).eq("user_id",adminUser.id);
   if(profileUpdate.error)throw profileUpdate.error;profileSaved=true;
   const theme=String(fd.get("theme")),primary_color=String(fd.get("primary_color")),secondary_color=String(fd.get("secondary_color"));
   const settingUpdate=await sb.from("wm_site_settings").update({theme,primary_color,secondary_color,legal_version,updated_at:new Date().toISOString()}).eq("id",1);
   if(settingUpdate.error)throw settingUpdate.error;settingsSaved=true;
   profile={...profile,display_name,avatar_path};settings={theme,primary_color,secondary_color,legal_version};await refreshData();render();
   if(previousAvatar&&previousAvatar!==avatar_path){const cleanup=await sb.storage.from("wm-media").remove([previousAvatar]);if(cleanup.error)toast(`${L().saved}: ${cleanup.error.message}`);else toast(L().saved)}else toast(L().saved);
  }catch(error){
   const rollbackErrors=[];
   if(settingsSaved){const r=await sb.from("wm_site_settings").update(settings).eq("id",1);if(r.error)rollbackErrors.push(r.error.message)}
   if(profileSaved){const r=await sb.from("wm_profiles").update({display_name:profile.display_name,avatar_path:profile.avatar_path}).eq("user_id",adminUser.id);if(r.error)rollbackErrors.push(r.error.message)}
   if(adminSaved){const r=await sb.from("wm_admins").update({display_name:profile.display_name,avatar_path:profile.avatar_path}).eq("user_id",adminUser.id);if(r.error)rollbackErrors.push(r.error.message)}
   if(uploaded){const cleanup=await sb.storage.from("wm-media").remove([uploaded]);if(cleanup.error)rollbackErrors.push(cleanup.error.message)}
   toast([error.message||L().bad,...rollbackErrors].join(" · "));
  }finally{busy=false}
  return;
 }
 if(e.target.id==="category-form"){e.preventDefault();const fd=new FormData(e.target),{error}=await sb.from("wm_categories").insert({name_ar:String(fd.get("name_ar")).trim(),name_en:String(fd.get("name_en")).trim(),position:categories.length+1});if(error)toast(error.message);else{await refreshData();render()}}
});
$("#ad").addEventListener("input",e=>{
 const form=e.target.closest("#news-form");if(!form)return;
 if(e.target.name==="watermark_size")form.querySelector("[data-watermark-size-output]").value=`${e.target.value}%`;
 if(e.target.name==="watermark_opacity")form.querySelector("[data-watermark-opacity-output]").value=`${e.target.value}%`;
 if(["watermark_size","watermark_opacity"].includes(e.target.name))scheduleWatermarkPreview(form);
});
$("#ad").addEventListener("change",e=>{
 const form=e.target.closest("#news-form");if(!form)return;
 if(e.target.name==="cover")form.querySelector("[data-clear-selected-cover]").hidden=!e.target.files?.length;
 if(e.target.name==="watermark_enabled"){
  const enabled=e.target.checked;
  for(const name of ["watermark_position","watermark_size","watermark_opacity"])form.elements[name].disabled=!enabled;
  form.querySelector("[data-watermark-cancel]").disabled=!enabled;
 }
 if(["cover","watermark_enabled","watermark_position"].includes(e.target.name))scheduleWatermarkPreview(form);
});
$("#ad").addEventListener("change",e=>{
 if(e.target.name!=="topic_slug"||!e.target.form||e.target.form.id!=="ai-generate-form")return;
 const topic=aiData?.topics.find(item=>item.slug===e.target.value);
 if(topic)e.target.form.elements.topic.value=lang==="ar"?topic.name_ar:topic.name_en;
});
$("#ad").addEventListener("change",e=>{
 const input=e.target,form=input.form;
 if(input.name!=="avatar"||!["site-settings-form","ai-agent-form"].includes(form?.id))return;
 const preview=form.querySelector("[data-admin-avatar-preview]"),file=input.files?.[0];
 if(!preview)return;
 clearPreviewUrls();
 const cancel=form.querySelector("[data-clear-avatar]");
 if(file){preview.src=previewUrl(file);preview.hidden=false;if(cancel)cancel.hidden=false;return}
 preview.src=preview.dataset.existingSrc||"";preview.hidden=!preview.dataset.existingSrc;
 if(cancel)cancel.hidden=true;
});
$("#ad").addEventListener("click",async e=>{
 const b=e.target.closest("button");if(!b)return;
 if(b.hasAttribute("data-clear-avatar")){const form=b.closest("#site-settings-form");form.elements.avatar.value="";form.elements.avatar.dispatchEvent(new Event("change",{bubbles:true}));return}
 if(b.hasAttribute("data-admin-more")){const menu=b.parentElement.querySelector(".admin-more-menu"),open=menu.hidden;menu.hidden=!open;b.setAttribute("aria-expanded",String(open));return}
 if(b.hasAttribute("data-watermark-cancel")){const form=b.closest("#news-form");form.elements.watermark_enabled.checked=false;form.elements.watermark_enabled.dispatchEvent(new Event("change",{bubbles:true}));return}
 if(b.hasAttribute("data-clear-selected-cover")){const form=b.closest("#news-form");form.elements.cover.value="";b.hidden=true;scheduleWatermarkPreview(form);return}
 if(b.dataset.adminPassword!==undefined){const input=b.parentElement.querySelector("input"),visible=input.type==="password";input.type=visible?"text":"password";b.innerHTML=passwordIcon(visible);b.setAttribute("aria-label",visible?L().hidePassword:L().showPassword);b.setAttribute("aria-pressed",String(visible));return}
 if(b.id==="lang"){lang=lang==="ar"?"en":"ar";try{const st=JSON.parse(localStorage.getItem("wm")||"{}");st.lang=lang;localStorage.setItem("wm",JSON.stringify(st))}catch{}render();return}
 if(b.id==="logout"){const {error}=await sb.auth.signOut();if(error)toast(error.message);else{adminUser=null;gate()}return}
 if(b.id==="new-news"){editing=null;render();return}
 if(b.dataset.tab){tab=b.dataset.tab;editing=null;if(tab==="media")await loadMediaFiles();if(tab==="ai"){try{await loadAIDashboard()}catch(error){toast(error.message)}}render();return}
 if(b.dataset.replyComment){const form=$(`[data-reply-form="${CSS.escape(b.dataset.replyComment)}"]`);if(form){form.hidden=!form.hidden;if(!form.hidden)form.querySelector("textarea")?.focus()}return}
 if(b.dataset.aiProviderEdit){aiEditingProvider=aiData?.providers.find(provider=>provider.id===b.dataset.aiProviderEdit)||null;render();return}
 if(b.dataset.aiProviderClear!==undefined){aiEditingProvider=null;render();return}
 if(b.dataset.aiProviderDelete){if(!confirm(L().sure))return;try{await aiRequest("delete-provider",{id:b.dataset.aiProviderDelete});await loadAIDashboard();render();toast(AI().success)}catch(error){toast(error.message)}return}
 if(b.dataset.aiTestProvider!==undefined){
  const form=$("#ai-provider-form"),fd=new FormData(form),payload=Object.fromEntries(fd.entries());
  if(!payload.api_key&&payload.id)payload.id=String(payload.id);else delete payload.id;
  try{const result=await aiRequest("test-provider",payload);toast(`${AI().success}: ${result.test.model_id}`)}catch(error){toast(error.message)}return;
 }
 if(b.dataset.aiAgentEdit){aiEditingAgent=aiData?.agents.find(agent=>agent.id===b.dataset.aiAgentEdit)||null;render();return}
 if(b.dataset.aiAgentClear!==undefined){aiEditingAgent=null;render();return}
 if(b.dataset.aiEdit){aiEditingPost=b.dataset.aiEdit;render();return}
 if(b.hasAttribute("data-ai-edit-cancel")){aiEditingPost=null;render();return}
 if(b.dataset.aiApprove){
  try{await aiRequest("approve-post",{id:b.dataset.aiApprove});await loadAIDashboard();await refreshData();render();toast(AI().success)}catch(error){toast(error.message)}return;
 }
 if(b.dataset.aiCancel){
  if(!confirm(L().sure))return;
  try{await aiRequest("cancel-post",{id:b.dataset.aiCancel});await loadAIDashboard();render();toast(AI().success)}catch(error){toast(error.message)}return;
 }
 if(b.dataset.aiDelete){
  if(!confirm(L().sure))return;
  try{await aiRequest("delete-post",{id:b.dataset.aiDelete});await loadAIDashboard();await refreshData();render();toast(AI().success)}catch(error){toast(error.message)}return;
 }
 if(b.dataset.aiReplyComment){
  const agentId=b.dataset.agentId;
  if(!agentId){toast(lang==="ar"?"اختر حساب AI وردوده أولاً.":"Choose an AI account with replies enabled first.");return}
  try{const result=await aiRequest("ai-comment-reply",{comment_id:b.dataset.aiReplyComment,agent_id:agentId});await refreshData();await loadAIDashboard();render();toast(`${AI().success}: ${result.reply.content}`)}catch(error){toast(error.message)}return;
 }
 if(b.hasAttribute("data-ai-confirm")){
  if(!aiPendingPlan)return;
  try{const result=await aiRequest("confirm-chat",{command_id:aiPendingPlan.command_id});aiChatMessages.push({role:"assistant",text:AI().success,result:result.result});aiPendingPlan=null;await loadAIDashboard();await refreshData();render()}catch(error){toast(error.message)}return;
 }
 if(b.hasAttribute("data-ai-cancel-plan")){
  if(aiPendingPlan?.command_id){try{await aiRequest("cancel-chat",{command_id:aiPendingPlan.command_id})}catch(error){toast(error.message);return}}
  aiPendingPlan=null;render();return;
 }
 if(b.dataset.edit){editing=articles.find(a=>a.id===b.dataset.edit);if(editing?.submission_comment_id){const {data,error}=await sb.from("wm_news_comments").select("content").eq("id",editing.submission_comment_id).maybeSingle();if(error){toast(error.message);return}editing={...editing,submission_comment:data?.content||""}}tab="news";render();scrollTo(0,0);return}
 if(b.dataset.deleteNews){
  if(!confirm(L().sure))return;const article=articles.find(item=>item.id===b.dataset.deleteNews);
  const {error}=await sb.from("wm_news_articles").delete().eq("id",b.dataset.deleteNews);
  if(error)toast(error.message);else{
   const paths=[article?.image_path,article?.original_image_path,...(article?.extra_images||[]),...(article?.video_paths||[])].filter(Boolean);
   const cleanup=paths.length?await sb.storage.from("wm-media").remove([...new Set(paths)]):{error:null};
   if(cleanup.error)toast(`${L().saved}: ${cleanup.error.message}`);
   await refreshData();render();
  }return;
 }
 if(b.dataset.deleteFile){
  const path=decodeURIComponent(b.dataset.deleteFile);if(!confirm(L().sure))return;
  const {error}=await sb.storage.from("wm-media").remove([path]);
  if(error){toast(error.message);return}
  if(await loadMediaFiles()){render();toast(L().saved)}return;
 }
 if(b.dataset.removeCover&&editing){
  const oldPaths=[editing.image_path,editing.original_image_path].filter(Boolean);
  const {error}=await sb.from("wm_news_articles").update({image_path:null,original_image_path:null,watermark_enabled:false}).eq("id",editing.id);
  if(error){toast(error.message);return}
  editing={...editing,image_path:null,original_image_path:null,watermark_enabled:false};
  const cleanup=oldPaths.length?await sb.storage.from("wm-media").remove([...new Set(oldPaths)]):{error:null};
  await refreshData();render();if(cleanup.error)toast(`${L().saved}: ${cleanup.error.message}`);return;
 }
 if(b.dataset.removeMedia&&editing){
  const path=decodeURIComponent(b.dataset.path),key=b.dataset.removeMedia==="extra"?"extra_images":"video_paths",next=(editing[key]||[]).filter(x=>x!==path);
  const {error}=await sb.from("wm_news_articles").update({[key]:next}).eq("id",editing.id);
  if(error){toast(error.message);return}
  editing={...editing,[key]:next};const cleanup=await sb.storage.from("wm-media").remove([path]);
  await refreshData();render();if(cleanup.error)toast(`${L().saved}: ${cleanup.error.message}`);return;
 }
 if(b.dataset.publish){const {error}=await sb.from("wm_news_articles").update({status:"published",published_at:new Date().toISOString()}).eq("id",b.dataset.publish);if(error)toast(error.message);else{await refreshData();render()}return}
 if(b.dataset.deleteComment){if(!confirm(L().sure))return;const {error}=await sb.from("wm_news_comments").delete().eq("id",b.dataset.deleteComment);if(error)toast(error.message);else{await refreshData();render()}return}
 if(b.dataset.pinComment){const comment=comments.find(c=>c.id===b.dataset.pinComment);const {error}=await sb.from("wm_news_comments").update({is_featured:!comment.is_featured}).eq("id",comment.id);if(error)toast(error.message);else{await refreshData();render()}return}
 if(b.dataset.deleteCategory){if(!confirm(L().sure))return;const {error}=await sb.from("wm_categories").delete().eq("id",b.dataset.deleteCategory);if(error)toast(error.message);else{await refreshData();render()}return}
 if(b.dataset.blockUser){
  const blocked=b.dataset.blocked!=="true";
  if(blocked&&b.dataset.blockUser===adminUser.id){toast(L().selfBlock);return}
  if(!confirm(`${blocked?L().block:L().unblock}?`))return;
  if(apiNeedsConfiguration){toast(moderationApiText());return}
  const {data:sessionData,error:sessionError}=await sb.auth.getSession();if(sessionError||!sessionData.session){toast(sessionError?.message||L().unauth);return}
  try{
   const response=await fetch(`${API_BASE}/api/admin/users/${encodeURIComponent(b.dataset.blockUser)}/block`,{method:"POST",headers:{Authorization:`Bearer ${sessionData.session.access_token}`,"Content-Type":"application/json"},body:JSON.stringify({blocked})});
   await apiResponseJson(response);
   if(await refreshData())render();
  }catch(error){toast(apiFetchError(error))}return;
 }
 if(b.dataset.toggleAdmin){
  const user=users.find(item=>item.user_id===b.dataset.toggleAdmin);if(!user)return;
  const {error}=user.is_admin?await sb.from("wm_admins").delete().eq("user_id",user.user_id):await sb.from("wm_admins").insert({user_id:user.user_id,display_name:user.display_name||"Admin",avatar_path:user.avatar_path||null});
  if(error){toast(error.message);return}
  if(user.user_id===adminUser.id){await sb.auth.signOut();authorizedAdmin=false;adminUser=null;gate();return}
  if(await refreshData())render();
 }
});
sb.auth.onAuthStateChange((_event,session)=>setTimeout(()=>checkAdmin(session),0));
sb.auth.getSession().then(({data,error})=>{if(error){toast(error.message);gate()}else if(data.session)checkAdmin(data.session);else gate()});

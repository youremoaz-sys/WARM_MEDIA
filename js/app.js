const $=s=>document.querySelector(s),R=document.documentElement;
const SUPABASE_URL="https://jntlxhkftcdbepkfppdi.supabase.co",SUPABASE_KEY="sb_publishable_KIyYdrrserJ07BVMm8BDhw_Phb-X7No";
const sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY);
let currentUser=null,currentProfile=null,currentAdmin=null,currentLegalConsent=null,newsStats={},categoryNames=[],categoryRows=[],publicAdmins=[],publicAgents=[],newsSearch="",newsCategory="",commentsRequest=0,pendingInteraction=null,savedArticleIds=new Set(),profileTab="posts",activeCommentsChannel=null,activeCommentsRoot=null,commentsChannelGeneration=0,commentRefreshTimer=null,viewedArticleIds=new Set(),newsOffset=0,hasMoreNews=false,newsPageBusy=false,avatarPreviewUrl=null,newsLoadPromise=null,fallbackVisitorId=null,spyFrame=0;
const NEWS_PAGE_SIZE=12;
const NEWS_COLUMNS="id,title,body,category_id,author_id,author_name,source,image_path,extra_images,video_paths,is_breaking,published_at,created_at,view_count,ai_agent_id,ai_scheduled_post_id";
const U={ar:{account:"الحساب",guest:"زائر",loadMore:"تحميل أخبار أقدم",signIn:"تسجيل الدخول",signUp:"إنشاء حساب",signOut:"تسجيل الخروج",profile:"الملف الشخصي",email:"البريد الإلكتروني",password:"كلمة المرور",showPassword:"إظهار كلمة المرور",hidePassword:"إخفاء كلمة المرور",newPassword:"كلمة المرور الجديدة",confirm:"تأكيد كلمة المرور",name:"الاسم",avatar:"الصورة الشخصية",save:"حفظ",savePost:"حفظ المنشور",savedPost:"محفوظ",unsavePost:"إزالة من المحفوظات",posts:"منشوراتي",likedPosts:"أعجبتني",savedPosts:"المحفوظات",accountSettings:"إعدادات الحساب",noPosts:"لا توجد منشورات بعد.",noLikedPosts:"لم تعجبك منشورات بعد.",noSavedPosts:"لا توجد منشورات محفوظة.",changeEmail:"تغيير البريد الإلكتروني",newEmail:"البريد الإلكتروني الجديد",changePassword:"تغيير كلمة المرور",emailVerification:"سيُرسل رابط تحقق إلى بريدك الجديد.",emailChanged:"تم إرسال رابط التحقق إلى البريد الجديد.",close:"إغلاق",error:"تعذر إكمال العملية.",authError:"تحقق من البيانات المدخلة.",authRequired:"يلزم تسجيل الدخول للتفاعل.",signInPrompt:"سجّل الدخول أو أنشئ حسابًا للمتابعة.",registered:"تم إنشاء الحساب وتسجيل الدخول بنجاح.",loginSuccess:"مرحباً بك! تم تسجيل الدخول بنجاح.",verifyEmail:"تحقق من بريدك لتأكيد الحساب، ثم سجّل الدخول.",resetSent:"تم إرسال رابط استعادة كلمة المرور.",passwordChanged:"تم تحديث كلمة المرور.",profileSaved:"تم تحديث الملف الشخصي.",commentDeleted:"تم حذف التعليق.",commentUpdated:"تم تعديل التعليق.",likes:"إعجاب",comments:"تعليقات",send:"نشر التعليق",commentPlaceholder:"اكتب تعليقك…",search:"ابحث في الأخبار",allCategories:"كل التصنيفات",language:"تغيير اللغة",share:"مشاركة",copyLink:"نسخ الرابط",copied:"تم نسخ الرابط",admin:"Admin",adminPanel:"لوحة تحكم الأدمن",terms:"شروط الاستخدام",privacy:"سياسة الخصوصية",acceptLegal:"أوافق على شروط الاستخدام وسياسة الخصوصية",consentRequired:"يجب الموافقة على الشروط وسياسة الخصوصية للمتابعة.",updatedLegal:"تم تحديث الشروط أو سياسة الخصوصية. راجع النص الحالي ووافق للمتابعة.",continue:"متابعة",legalSaved:"تم حفظ موافقتك.",edit:"تعديل",delete:"حذف",cancel:"إلغاء",uploadError:"الملف غير مدعوم أو حجمه أكبر من 100MB.",defaultAvatar:"مستخدم"},en:{account:"Account",guest:"Guest",loadMore:"Load older news",signIn:"Sign in",signUp:"Create account",signOut:"Sign out",profile:"Profile",email:"Email",password:"Password",showPassword:"Show password",hidePassword:"Hide password",newPassword:"New password",confirm:"Confirm password",name:"Name",avatar:"Profile photo",save:"Save",savePost:"Save post",savedPost:"Saved",unsavePost:"Remove saved post",posts:"My posts",likedPosts:"Liked",savedPosts:"Saved",accountSettings:"Account settings",noPosts:"No posts yet.",noLikedPosts:"You haven't liked any posts yet.",noSavedPosts:"No saved posts yet.",changeEmail:"Change email",newEmail:"New email address",changePassword:"Change password",emailVerification:"A verification link will be sent to your new email.",emailChanged:"A verification link was sent to your new email.",close:"Close",error:"Could not complete the request.",authError:"Check the information and try again.",authRequired:"Sign in is required to interact.",signInPrompt:"Sign in or create an account to continue.",registered:"Account created and signed in.",loginSuccess:"Welcome! You are now signed in.",verifyEmail:"Confirm your email, then sign in.",resetSent:"Password reset email sent.",passwordChanged:"Password updated.",profileSaved:"Profile updated.",commentDeleted:"Comment deleted.",commentUpdated:"Comment updated.",likes:"Like",comments:"Comments",send:"Post comment",commentPlaceholder:"Write your comment…",search:"Search news",allCategories:"All categories",language:"Change language",share:"Share",copyLink:"Copy link",copied:"Link copied",admin:"Admin",adminPanel:"Admin dashboard",terms:"Terms of use",privacy:"Privacy policy",acceptLegal:"I agree to the Terms of Use and Privacy Policy",consentRequired:"You must accept the terms and privacy policy to continue.",updatedLegal:"The terms or privacy policy have changed. Review the current documents and accept to continue.",continue:"Continue",legalSaved:"Your consent has been saved.",edit:"Edit",delete:"Delete",cancel:"Cancel",uploadError:"Unsupported file or size exceeds 100MB.",defaultAvatar:"User"}};
const LEGAL={ar:{terms:{title:"شروط الاستخدام",sections:[["استخدام المنصة","تُقدَّم Z MEDIA لعرض الأخبار والمحتوى والتفاعل معه. باستخدامك للموقع، توافق على هذه الشروط وعلى الالتزام بالقوانين المعمول بها."],["الحسابات والمحتوى","أنت مسؤول عن صحة معلومات حسابك وعن المحتوى الذي تنشره. لا تنشر مواد غير قانونية أو مضللة عمدًا أو تنتهك حقوق الآخرين أو خصوصيتهم. لا تشارك كلمة مرورك مع أحد."],["التعليقات والإشراف","قد تُعرض التعليقات والملفات الشخصية علنًا. يمكن للمسؤولين إزالة المحتوى المخالف أو حظر الحسابات التي تسيء استخدام المنصة. لا تمنح صفة المسؤول أو التوثيق إلا بقرار إداري موثوق."],["المحتوى الإخباري","تُعرض الأخبار لأغراض إعلامية. قد تتغير المعلومات أو تُصحح، ولا تمثل المواد المنشورة ضمانًا لاكتمالها أو دقتها في كل وقت."],["التوفر والتغييرات","قد تتوقف بعض الوظائف مؤقتًا للصيانة أو لأسباب تقنية. يجوز تحديث الشروط عند الحاجة؛ وتُطلب الموافقة مجددًا عند تغيير رقم الإصدار."],["التواصل والإنهاء","يمكنك التوقف عن استخدام المنصة في أي وقت. لمعالجة طلب متعلق بحسابك أو محتواك، تواصل مع إدارة Z MEDIA عبر قناة الدعم التي توفرها المنصة."]]},privacy:{title:"سياسة الخصوصية",sections:[["البيانات التي نجمعها","عند إنشاء حساب، يعالج Supabase بيانات المصادقة مثل البريد الإلكتروني، ويُخزَّن اسم العرض والصورة الشخصية في ملف الحساب. عند استخدام التفاعلات، تُحفظ التعليقات والإعجابات ومعرّف الخبر ووقت الإنشاء."],["كيف تُستخدم البيانات","تُستخدم البيانات لإنشاء الحساب وإدارته، وعرض الملف الشخصي والتعليقات، وحفظ الإعجابات، وتأمين المنصة، وإدارة المحتوى. لا نخزن كلمات المرور كنص مكشوف؛ تتم المصادقة عبر Supabase Auth."],["المحتوى الظاهر للآخرين","الأخبار المنشورة والتعليقات وأسماء العرض والصور المرتبطة بها قد تكون مرئية للزوار. البريد الإلكتروني وبيانات المصادقة ليست جزءًا من المحتوى العام."],["التخزين والخدمات","تُعالج البيانات في قاعدة بيانات Supabase وStorage الخاصة بالمشروع. تُخزَّن تفضيلات اللغة والثيم محليًا في متصفحك، كما يستخدم الموقع جلسة Supabase لإبقائك مسجلًا عند اختيارك ذلك."],["الأمان والمشاركة","تُطبَّق سياسات صلاحيات على قاعدة البيانات والملفات، وتُحفظ مفاتيح الإدارة السرية على الخادم فقط. لا توجد حماية تقنية مضمونة بالكامل. قد تُعالَج البيانات بواسطة مزود الخدمة لتشغيل خدماته، ولا نبيع بيانات الحسابات."],["الاحتفاظ والتحكم","يمكنك تعديل اسمك وصورتك من الملف الشخصي. تبقى البيانات ما دام الحساب والمحتوى قائمين، ما لم تُحذف أو يلزم الاحتفاظ بها لأسباب تشغيلية أو قانونية. لطلب حذف الحساب أو الاستفسار عن بياناتك، تواصل مع إدارة المنصة."]]}},en:{terms:{title:"Terms of Use",sections:[["Using the platform","Z MEDIA provides news and related content for viewing and interaction. By using the site, you agree to these terms and applicable laws."],["Accounts and content","You are responsible for your account information and the content you submit. Do not post unlawful or deliberately misleading material, or material that violates another person's rights or privacy. Keep your password private."],["Comments and moderation","Comments and profile details may be public. Administrators may remove violating content or block accounts that misuse the platform. Administrator and verified status can only be assigned through trusted administration."],["News content","News is provided for informational purposes. Information may change or be corrected; publication does not guarantee completeness or continuing accuracy."],["Availability and changes","Features may be unavailable temporarily for maintenance or technical reasons. These terms may be updated when needed; consent is requested again when the version changes."],["Contact and termination","You may stop using the platform at any time. Contact Z MEDIA administration through the support channel provided by the platform for account or content requests."]]},privacy:{title:"Privacy Policy",sections:[["Data we process","When you register, Supabase Auth processes authentication details such as your email. Your display name and profile image are stored with your profile. Interactions store comment text, likes, the related article ID, and creation time."],["How data is used","Data is used to create and manage accounts, show profiles and comments, save likes, secure the platform, and administer content. Passwords are not stored as readable text; authentication is handled by Supabase Auth."],["Information visible to others","Published news, comments, display names, and associated profile images may be visible to visitors. Email and authentication data are not part of public content."],["Storage and services","Data is processed in this project's Supabase database and Storage. Language and theme preferences are stored locally in your browser. Supabase session storage keeps you signed in when you choose to sign in."],["Security and sharing","Database and file access policies are used, and administrative secrets are kept on the server. No technical protection is absolute. The service provider may process data to operate its services; account data is not sold."],["Retention and control","You can edit your display name and profile image from your profile. Data remains while the account and content remain unless deleted or retained for operational or legal reasons. Contact platform administration to request account deletion or ask about your data."]]}}};
const COMMENT_TEXT={ar:{failed:"تعذر نشر التعليق. تحقق من اتصالك وحاول مجددًا.",loadFailed:"تعذر تحميل التعليقات. حاول تحديث الخبر.",editFailed:"تعذر تعديل التعليق. تحقق من اتصالك وحاول مجددًا.",deleteFailed:"تعذر حذف التعليق. تحقق من اتصالك وحاول مجددًا.",duplicate:"هذا التعليق قيد الإرسال بالفعل.",more:"عرض المزيد من التعليقات"},en:{failed:"Could not post the comment. Check your connection and try again.",loadFailed:"Could not load comments. Try refreshing the article.",editFailed:"Could not edit the comment. Check your connection and try again.",deleteFailed:"Could not delete the comment. Check your connection and try again.",duplicate:"This comment is already being submitted.",more:"Show more comments"}};
const pendingCommentKeys=new Set(),pendingCommentActions=new Set(),pendingSocialActions=new Set(),commentLoadPromises=new WeakMap();
let legalVersion="1.0";
const UX=()=>U[st.lang]||U.ar;
function interactionIcon(name,active=false){
 const paths={
  like:'<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/>',
  comment:'<path d="M21 11.5a8.4 8.4 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.4 8.4 0 0 1-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.4 8.4 0 0 1 3.8-.9h.5a8.5 8.5 0 0 1 8 8v.5Z"/>',
  share:'<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.7 10.7 6.6-4.4m-6.6 7 6.6 4.3"/>',
  copy:'<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/>',
  save:'<path d="M6 4.8A1.8 1.8 0 0 1 7.8 3h8.4A1.8 1.8 0 0 1 18 4.8V21l-6-4-6 4V4.8Z"/>'
 };
 return `<svg class="interaction-icon${active?" active":""}" viewBox="0 0 24 24" aria-hidden="true" fill="${active&&name==="like"?"currentColor":"none"}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`;
}
function addCopyLinkButtons(root=document){
 root.querySelectorAll("[data-share]").forEach(share=>{
  if(share.nextElementSibling?.hasAttribute("data-copy-share"))return;
  const button=document.createElement("button");button.type="button";button.dataset.copyShare=share.dataset.share;
  button.setAttribute("aria-label",UX().copyLink);button.title=UX().copyLink;button.innerHTML=interactionIcon("copy");
  share.after(button);
 });
}
const T={ar:{brk:"عاجل",h1:"العالم كما يحدث، في مكان واحد",sub:"آخر الأخبار والتحليلات من Z MEDIA.",cta:"أحدث الأخبار",latest:"أحدث الأخبار",world:"الأخبار العالمية",cm:"التعليقات",send:"نشر",ph:"اكتب تعليقك…",ft:"© 2026 Z MEDIA. جميع الحقوق محفوظة.",termsLink:"شروط الاستخدام",privacyLink:"سياسة الخصوصية",langLabel:"تغيير اللغة",set:"الإعدادات",c1:"اللون الأساسي",c2:"اللون الثانوي",d3:"الكرة الأرضية ثلاثية الأبعاد",fx:"المؤثرات البصرية",reset:"إعادة الضبط",read:"اقرأ الخبر",reply:"رد",del:"حذف",like:"إعجاب",pin:"مميز",now:"الآن",views:"مشاهدة",language:"تغيير اللغة",nav:["الرئيسية","عاجل","عالمي","محلي","تقنية","اقتصاد","رياضة","تحليلات"],
th:{red:"أسود وأحمر",gold:"أسود وذهبي",blue:"أسود وأزرق",purple:"بنفسجي داكن",light:"الوضع الفاتح"},saved:"تم الحفظ",noNews:"لا توجد أخبار منشورة بعد.",noCm:"لا توجد تعليقات بعد.",cats:["عالمي","محلي","تقنية","اقتصاد","رياضة","تحليلات"]},
en:{brk:"BREAKING",h1:"The world as it happens, in one place",sub:"The latest news and analysis from Z MEDIA.",cta:"Latest news",latest:"Latest news",world:"World news",cm:"Comments",send:"Post",ph:"Write your comment…",ft:"© 2026 Z MEDIA. All rights reserved.",termsLink:"Terms of use",privacyLink:"Privacy policy",langLabel:"Change language",set:"Settings",c1:"Primary color",c2:"Secondary color",d3:"3D globe",fx:"Visual effects",reset:"Reset",read:"Read story",reply:"Reply",del:"Delete",like:"Like",pin:"Featured",now:"Just now",views:"views",language:"Change language",nav:["Home","Breaking","World","Local","Tech","Economy","Sports","Analysis"],
th:{red:"Black & Red",gold:"Black & Gold",blue:"Black & Blue",purple:"Dark Purple",light:"Light Mode"},saved:"Saved",noNews:"No articles published yet.",noCm:"No comments yet.",cats:["World","Local","Tech","Economy","Sports","Analysis"]}};
const TH={red:["#ff2a2a","#7a0b12"],gold:["#f5b82e","#6b4a05"],blue:["#2a8bff","#0b2f6e"],purple:["#a24bff","#3b0b7a"],light:["#e0182d","#7a0b12"]};
const hues={red:"#2a0508",gold:"#241a05",blue:"#05142a",purple:"#16052a",light:"#ece3e4"};
let st={lang:"ar",theme:"red",p:TH.red[0],s:TH.red[1],d3:true,fx:true};
try{Object.assign(st,JSON.parse(localStorage.getItem("wm")||"{}"))}catch(e){}
const save=()=>{try{localStorage.setItem("wm",JSON.stringify(st))}catch(e){}};
const L=()=>T[st.lang];
function authErrorText(error){
 const code=String(error?.code||"").toLowerCase(),message=String(error?.message||"");
 const messages={
  invalid_credentials:{ar:"البريد الإلكتروني أو كلمة المرور غير صحيحة.",en:"Email or password is incorrect."},
  email_not_confirmed:{ar:"يرجى تأكيد بريدك الإلكتروني قبل تسجيل الدخول.",en:"Confirm your email address before signing in."},
  user_already_exists:{ar:"يوجد حساب بهذا البريد الإلكتروني بالفعل.",en:"An account with this email already exists."},
  email_exists:{ar:"يوجد حساب بهذا البريد الإلكتروني بالفعل.",en:"An account with this email already exists."},
  weak_password:{ar:"كلمة المرور ضعيفة؛ استخدم كلمة مرور أقوى.",en:"The password is too weak; choose a stronger password."},
  otp_expired:{ar:"انتهت صلاحية الرابط. اطلب رابطًا جديدًا.",en:"This link has expired. Request a new one."},
  access_denied:{ar:"رابط الاستعادة غير صالح أو انتهت صلاحيته.",en:"The recovery link is invalid or has expired."},
  too_many_requests:{ar:"محاولات كثيرة. انتظر قليلًا ثم حاول مجددًا.",en:"Too many attempts. Wait a little and try again."}
 };
 if(messages[code])return messages[code][st.lang]||messages[code].en;
 if(/already registered|already exists/i.test(message))return messages.user_already_exists[st.lang]||messages.user_already_exists.en;
 if(/invalid login credentials/i.test(message))return messages.invalid_credentials[st.lang]||messages.invalid_credentials.en;
 return UX().authError;
}
const hex2rgb=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)).join(",");
function paint(){
 R.style.setProperty("--p",st.p);R.style.setProperty("--s",st.s);R.style.setProperty("--glow","rgba("+hex2rgb(st.p)+",.45)");
 R.style.setProperty("--bg2",hues[st.theme]||hues.red);
 R.dataset.theme=st.theme==="light"?"light":"dark";
 $("#p1").value=st.p;$("#p2").value=st.s;$("#t3").checked=st.d3;$("#tf").checked=st.fx;
 R.style.setProperty("--fx",st.fx?1:0);
 $("#globe").style.display=st.d3&&!lowPowerDevice&&!prefersReducedMotion?"block":"none";
 syncGlobeAnimation();
}
function text(){
 const l=L();R.lang=st.lang;R.dir=st.lang==="ar"?"rtl":"ltr";
 $(".wm-close")?.setAttribute("aria-label",UX().close);$(".wm-legal-close")?.setAttribute("aria-label",UX().close);
 categoryNames=[];categoryRows.forEach(category=>categoryNames[category.id]=st.lang==="ar"?category.name_ar:category.name_en);
 $("#lang").setAttribute("aria-label",UX().language);$("#lang").setAttribute("title",UX().language);
 $("#language-menu").innerHTML=`<button type="button" data-language="ar" class="${st.lang==="ar"?"selected":""}"><span>ع</span> العربية</button><button type="button" data-language="en" class="${st.lang==="en"?"selected":""}"><span>A</span> English</button>`;
 $("#lang").setAttribute("aria-expanded",String(!$("#language-menu").hidden));
 $("#account small").textContent=currentUser?(currentProfile?.display_name||UX().account):UX().guest;
 $("#account").setAttribute("aria-label",currentUser?UX().profile:UX().guest);
 $("#news-search").placeholder=UX().search;
 $("#news-category").innerHTML=`<option value="">${UX().allCategories}</option>`+categoryRows.map(category=>`<option value="${category.id}">${esc(categoryNames[category.id])}</option>`).join("");
 $("#news-category").value=newsCategory;
 $("#news-search").value=newsSearch;
 $("#category-selected").textContent=newsCategory!==""?(categoryNames[Number(newsCategory)]||UX().allCategories):UX().allCategories;
 const categoryIcons=["◉","⌂","⌘","◇","⚽","◈"];
 $("#category-menu").innerHTML=`<button type="button" data-filter-category="" class="${newsCategory===""?"selected":""}"><span>▦</span>${UX().allCategories}</button>`+categoryRows.map((category,i)=>`<button type="button" data-filter-category="${category.id}" class="${newsCategory===String(category.id)?"selected":""}"><span>${categoryIcons[i]||"◈"}</span>${esc(categoryNames[category.id])}</button>`).join("");
 document.querySelectorAll("[data-t]").forEach(e=>e.textContent=String(l[e.dataset.t]||"").replaceAll("Z MEDIA","Z MEDIA"));
 document.querySelectorAll("[data-ph]").forEach(e=>e.placeholder=l[e.dataset.ph]);
 const ids=["top","latest","world","latest","latest","latest","latest","latest"];
 $("#nav").innerHTML=l.nav.map((n,i)=>`<a href="#${ids[i]}">${n}</a>`).join("");
 const ic=p=>`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${p}</svg>`;
 $("#bnav").innerHTML=`<i class="pill"></i><a href="#top" aria-label="${l.nav[0]}">${ic('<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>')}</a><a href="#latest" aria-label="${l.latest}">${ic('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h10M7 13h10M7 17h6"/>')}</a><a href="#world" aria-label="${l.world}">${ic('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>')}</a><a href="#latest" aria-label="${l.latest}">${ic('<path d="M12 21s-8-4.7-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 6.3-8 11-8 11z"/>')}</a><button id="bset" aria-label="${l.set}">${ic('<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>')}</button>`;
 $("#bset").onclick=()=>{$("#panel").classList.add("open");mv(4)};
 spy();
 $("#ths").innerHTML=Object.keys(TH).map(k=>`<button data-k="${k}" class="${k===st.theme?"on":""}">${l.th[k]}</button>`).join("");
 renderNewsCards();
}
let newsSearchTimer;
$("#news-search").oninput=e=>{newsSearch=e.target.value;clearTimeout(newsSearchTimer);newsSearchTimer=setTimeout(text,180)};
$("#news-category").onchange=e=>{newsCategory=e.target.value;text()};
function newsCard(a,{priority=false}={}){
 const l=L(),time=new Date(a.ts).toLocaleString(st.lang==="ar"?"ar":"en",{dateStyle:"medium",timeStyle:"short"});
 return `<article class="card" data-id="${esc(a.id)}"><div class="img${a.img?"":" image-empty"}">${a.img?responsiveImage(a.image_path,{className:"news-cover",loading:priority?"eager":"lazy",fetchpriority:priority?"high":undefined,sizes:"(min-width:1025px) 33vw, (min-width:641px) 50vw, 100vw",alt:a.title}):""}<span class="category-badge">${esc(categoryNames[a.cat]||l.cats[a.cat-1]||"")}</span>${a.br?`<span class="tag-b">${l.brk}</span>`:""}</div>${imageTools(a)}<div class="bd"><div class="article-meta"><time datetime="${esc(new Date(a.ts).toISOString())}">${time}</time><span>${readingTime(a.body)}</span></div><h3>${esc(a.title)}</h3><p class="post-excerpt">${esc(a.body||"")}</p>${a.source?`<div class="meta">${sourceMarkup(a.source)}</div>`:""}<div class="post-byline">${postByline(a)}</div><div class="meta"><span data-views-for="${esc(a.id)}">${a.views||0} ${l.views}</span></div><div class="act post-actions"><button type="button" data-like="${esc(a.id)}" aria-label="${UX().likes}" aria-pressed="${Boolean(a.liked)}">${interactionIcon("like",Boolean(a.liked))}<span>${newsStats[a.id]?.like_count||0}</span></button><button type="button" data-comments="${esc(a.id)}" aria-label="${UX().comments}" aria-expanded="false">${interactionIcon("comment")}<span>${newsStats[a.id]?.comment_count||0}</span></button><button type="button" data-share="${esc(a.id)}" aria-label="${UX().share}">${interactionIcon("share")}</button><button type="button" data-save-post="${esc(a.id)}" aria-label="${savedArticleIds.has(a.id)?UX().unsavePost:UX().savePost}" aria-pressed="${savedArticleIds.has(a.id)}">${interactionIcon("save",savedArticleIds.has(a.id))}<span>${savedArticleIds.has(a.id)?UX().savedPost:UX().savePost}</span></button></div><section class="post-comments" data-post-comments="${esc(a.id)}" hidden><header class="post-comments-head"><h2>${L().cm} · ${newsStats[a.id]?.comment_count||0}</h2><button type="button" class="ib" data-close-comments aria-label="${UX().close}">✕</button></header><form class="cm-form post-comment-form" data-comment-form="${esc(a.id)}"><textarea name="content" maxlength="300" required placeholder="${UX().commentPlaceholder}"></textarea><button class="btn" type="submit">${UX().send}</button></form><div class="post-comment-list"></div></section><span class="more">${l.read}</span></div></article>`;
}
function readingTime(body){
 const count=String(body||"").trim().split(/\s+/).filter(Boolean).length;
 const minutes=Math.max(1,Math.ceil(count/200));
 return st.lang==="ar"?`${minutes} ${minutes===1?"دقيقة":"دقائق"} قراءة`:`${minutes} min read`;
}
function renderNewsCards({append=false,articleIds=null}={}){
 const l=L(),matches=[...A].sort((x,y)=>y.ts-x.ts).filter(a=>(!newsSearch||`${a.title} ${a.body} ${a.source}`.toLowerCase().includes(newsSearch.toLowerCase()))&&(!newsCategory||String(a.cat)===newsCategory));
 const visible=articleIds?matches.filter(article=>articleIds.has(article.id)):matches,world=visible.filter(a=>a.cat===1);
 const main=$("#g1"),worldGrid=$("#g2"),mainMarkup=visible.map((article,index)=>newsCard(article,{priority:!append&&index===0})).join(""),worldMarkup=world.map(article=>newsCard(article)).join("");
 if(append){if(mainMarkup)main.insertAdjacentHTML("beforeend",mainMarkup);if(worldMarkup)worldGrid.insertAdjacentHTML("beforeend",worldMarkup)}
 else{main.innerHTML=mainMarkup||`<p class="empty">${l.noNews}</p>`;worldGrid.innerHTML=worldMarkup}
 $("#world").hidden=!matches.some(a=>a.cat===1);
 addCopyLinkButtons(main);addCopyLinkButtons(worldGrid);
 if(append){main.querySelectorAll(".card:not([data-tilt-ready])").forEach(tilt);worldGrid.querySelectorAll(".card:not([data-tilt-ready])").forEach(tilt)}
 else tilt();
 const breaking=matches.filter(a=>a.br);
 $("#ticker").hidden=!breaking.length;$("#tk").textContent=breaking.map(a=>a.title).join("   •   ");
 const more=$("#news-load-more");more.hidden=!hasMoreNews;more.textContent=UX().loadMore;
}
function tilt(root=document){const cards=root.matches?.(".card")?[root]:root.querySelectorAll(".card");cards.forEach(c=>{
 if(c.dataset.tiltReady)return;c.dataset.tiltReady="true";
 if(!hoverPointer||prefersReducedMotion||lowPowerDevice)return;
 c.onpointermove=e=>{if(!st.fx||prefersReducedMotion||lowPowerDevice||e.pointerType==="touch")return;const r=c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5;c.style.transform=`rotateY(${x*10}deg) rotateX(${-y*10}deg) translateZ(8px)`};
 c.onpointerleave=()=>c.style.transform=""})}
function avatarUrl(path,transform){
 if(!path)return "";
 return sb.storage.from("wm-media").getPublicUrl(path,transform?{transform}:undefined).data.publicUrl;
}
function responsiveImage(path,{className="",loading="lazy",fetchpriority,sizes="100vw",alt=""}={}){
 const src=avatarUrl(path);if(!src)return "";
 const variants=[320,640,960].map(size=>`${esc(avatarUrl(path,{width:size,quality:75,format:"webp"}))} ${size}w`).join(", ");
 return `<img class="${className}" src="${esc(src)}" srcset="${variants}" sizes="${sizes}" data-fallback="${esc(src)}" alt="${esc(alt)}" loading="${loading}" decoding="async"${fetchpriority?` fetchpriority="${fetchpriority}"`:""}>`;
}
document.addEventListener("error",event=>{
 const image=event.target;
 if(!(image instanceof HTMLImageElement)||!image.dataset.fallback)return;
 image.removeAttribute("srcset");image.removeAttribute("sizes");image.src=image.dataset.fallback;delete image.dataset.fallback;
},{capture:true});
function avatarMarkup(name,path){
 const initial=esc((name||UX().defaultAvatar).trim().charAt(0).toUpperCase()||"W"),src=avatarUrl(path);
 return `<span class="av"><span class="av-initial">${initial}</span>${src?`<img src="${esc(src)}" width="40" height="40" alt="" loading="lazy" decoding="async" onerror="this.remove()">`:""}</span>`;
}
function verifiedBadge(){return `<span class="verified-badge" title="${st.lang==="ar"?"موثّق":"Verified"}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.2 16.4-4-4 1.7-1.7 2.3 2.3 6-6 1.7 1.7z"></path></svg></span>`}
function postByline(article){
 const agent=article.aiAgent,admin=article.admin,name=agent?.display_name||admin?.display_name||article.au||"Z MEDIA",avatar=agent?.avatar_path||admin?.avatar_path;
 const badge=agent?.is_verified||admin?verifiedBadge():"",role=agent?(st.lang==="ar"?"حساب إخباري":"News account"):admin?(st.lang==="ar"?"محرر":"Editor"):(st.lang==="ar"?"كاتب":"Author");
 return `${avatarMarkup(name,avatar)}<div><b>${esc(name)}</b> ${badge}<small>${role}</small></div>`;
}
function sourceMarkup(value){
 return String(value||"").split(/(https:\/\/[^\s<]+)/g).map(part=>{
  if(!part.startsWith("https://"))return esc(part);
  const url=part.replace(/[),.;|]+$/,""),tail=part.slice(url.length);
  try{const parsed=new URL(url);if(parsed.protocol!=="https:")return esc(part);return `<a href="${esc(parsed.href)}" target="_blank" rel="noopener noreferrer">${esc(url)}</a>${esc(tail)}`}catch{return esc(part)}
 }).join("");
}
function loadPostComments(articleId,root,{append=false,offset=0,refresh=false}={}){
 const key=`${append?"append":"replace"}:${offset}`,inFlight=commentLoadPromises.get(root);
 if(inFlight?.key===key)return inFlight.promise;
 if(!append&&!refresh&&root.dataset.commentsLoaded==="true")return Promise.resolve(true);
 const token=String(++commentsRequest);root.dataset.commentsRequest=token;
 const request=(async()=>{
  let result;
  try{result=await sb.rpc("wm_comment_thread_page",{p_article_id:articleId,p_root_limit:20,p_offset:offset})}
  catch(error){
   if(!append&&root.dataset.commentsLoaded!=="true"){const list=root.querySelector(".post-comment-list");if(list)list.innerHTML=`<p class="empty" role="alert">${COMMENT_TEXT[st.lang].loadFailed}</p>`}
   console.error("Loading comments failed:",error.message);toast(COMMENT_TEXT[st.lang].loadFailed);return false;
  }
  const {data,error}=result;
  if(error){if(!append&&root.dataset.commentsLoaded!=="true"){const list=root.querySelector(".post-comment-list");if(list)list.innerHTML=`<p class="empty" role="alert">${COMMENT_TEXT[st.lang].loadFailed}</p>`}toast(COMMENT_TEXT[st.lang].loadFailed);console.error("Loading comments failed:",error.message);return false}
  if(token!==root.dataset.commentsRequest||!root.isConnected)return false;
  const list=root.querySelector(".post-comment-list");if(!list)return false;
  const comments=data||[],total=Number(comments[0]?.total_count||0),loaded=append?offset+comments.length:comments.length;
  const markup=comments.map(comment=>commentNode(comment,articleId,0,comment.first_replies||[])).join("");
  if(append){list.querySelector(".empty")?.remove();if(markup)list.insertAdjacentHTML("beforeend",markup)}
  else list.innerHTML=markup||`<p class="empty">${L().noCm}</p>`;
  root.dataset.commentsOffset=String(loaded);root.dataset.commentsTotal=String(total);
  root.dataset.commentsLoaded="true";
  let more=root.querySelector("[data-load-comments]");
  if(total>loaded){
   if(!more){more=document.createElement("button");more.type="button";more.className="btn ghost comments-load-more";more.dataset.loadComments=articleId;list.after(more)}
   more.dataset.offset=String(loaded);more.textContent=`${COMMENT_TEXT[st.lang].more} (${total-loaded})`;
  }else more?.remove();
  return true;
 })().finally(()=>{if(commentLoadPromises.get(root)?.promise===request)commentLoadPromises.delete(root)});
 commentLoadPromises.set(root,{key,promise:request});
 return request;
}
async function watchPostComments(articleId,root){
 if(activeCommentsRoot===root&&activeCommentsChannel)return;
 const previous=activeCommentsChannel,generation=++commentsChannelGeneration;
 activeCommentsChannel=null;activeCommentsRoot=null;clearTimeout(commentRefreshTimer);commentRefreshTimer=null;
 if(previous){try{await sb.removeChannel(previous)}catch(error){console.error("Closing the previous comment channel failed:",error.message)}}
 if(generation!==commentsChannelGeneration||!root.isConnected||root.hidden)return;
 const channel=sb.channel(`wm-comments-${articleId}`);
 activeCommentsChannel=channel;activeCommentsRoot=root;
 channel
  .on("postgres_changes",{event:"*",schema:"public",table:"wm_news_comments",filter:`article_id=eq.${articleId}`},payload=>{
   clearTimeout(commentRefreshTimer);
   commentRefreshTimer=setTimeout(async()=>{
    if(activeCommentsRoot!==root||!root.isConnected||root.hidden||!root.getClientRects().length)return;
    const alreadyVisible=payload.eventType==="INSERT"&&payload.new?.id&&root.querySelector(`[data-comment-id="${CSS.escape(payload.new.id)}"]`);
    const pendingOwnInsert=payload.eventType==="INSERT"&&payload.new?.author_id===currentUser?.id&&pendingCommentKeys.size>0;
    if(pendingOwnInsert)return;
    if(!alreadyVisible)await loadPostComments(articleId,root,{refresh:true});
    const {data,error}=await sb.from("wm_news_stats").select("id,comment_count,like_count").eq("id",articleId).maybeSingle();
    if(error){toast(error.message);return}
    newsStats[articleId]=data||{id:articleId,comment_count:0,like_count:0};updateActionCounts(articleId);
   },180);
  })
  .subscribe(status=>{if(status==="CHANNEL_ERROR")toast(UX().error)});
}
function stopWatchingPostComments(root=null){
 if(root&&activeCommentsRoot!==root)return;
 const channel=activeCommentsChannel;activeCommentsChannel=null;activeCommentsRoot=null;
 commentsChannelGeneration++;clearTimeout(commentRefreshTimer);commentRefreshTimer=null;
 if(channel)sb.removeChannel(channel).then(status=>{if(status==="error")toast(UX().error)}).catch(error=>toast(error.message||UX().error));
}
function setPostCommentsOpen(root,open){
 if(open)document.querySelectorAll(".post-comments:not([hidden])").forEach(section=>{if(section!==root){section.hidden=true;const scope=section.closest(".card")||section.closest("#reader")||document;scope.querySelectorAll(`[data-comments="${CSS.escape(section.dataset.postComments)}"]`).forEach(button=>button.setAttribute("aria-expanded","false"));stopWatchingPostComments(section)}});
 root.hidden=!open;
 const articleId=root.dataset.postComments;
 const scope=root.closest(".card")||root.closest("#reader")||document;
 scope.querySelectorAll(`[data-comments="${CSS.escape(articleId)}"]`).forEach(button=>button.setAttribute("aria-expanded",String(open)));
 if(open){
  loadPostComments(articleId,root,{refresh:root.dataset.commentsLoaded==="true"});
  watchPostComments(articleId,root);
 }else stopWatchingPostComments(root);
}
function imageTools(article){
 if(!article.image_path)return "";
 return `<div class="post-media-tools" data-post-media-tools><button type="button" data-image-view="${esc(article.image_path)}">${st.lang==="ar"?"تكبير الصورة":"View image"}</button><button type="button" data-image-download="${esc(article.image_path)}">${st.lang==="ar"?"تنزيل الصورة":"Download image"}</button></div>`;
}
function openImageViewer(path,alt=""){
 const image=$("#wm-image-viewer img");if(!image||!path)return;
 image.src=avatarUrl(path);image.alt=alt;$("#wm-image-viewer").hidden=false;
}
function closeImageViewer(){
 const viewer=$("#wm-image-viewer");if(!viewer)return;
 viewer.hidden=true;const image=viewer.querySelector("img");if(image){image.removeAttribute("src");image.alt=""}
}
async function downloadArticleImage(path,button){
 if(!path||button.disabled)return;
 button.disabled=true;
 try{
  const {data,error}=await sb.storage.from("wm-media").download(path);
  if(error)throw error;
  const url=URL.createObjectURL(data),anchor=document.createElement("a");
  anchor.href=url;anchor.download=path.split("/").pop()||"z-media-image";anchor.setAttribute("aria-hidden","true");anchor.tabIndex=-1;
  Object.assign(anchor.style,{position:"fixed",insetInlineStart:"0",top:"0",width:"1px",height:"1px",opacity:"0"});
  document.body.append(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
 }catch(error){console.error("Downloading article image failed:",error.message);toast(error.message||UX().error)}
 finally{button.disabled=false}
}
function commentNode(comment,articleId,depth=0,firstReplies=[]){
  const ai=comment.reply_kind==="ai"||Boolean(comment.agent_id),name=comment.display_name||UX().defaultAvatar,avatar=comment.avatar_path,owner=Boolean(comment.author_id&&currentUser?.id===comment.author_id),isAdmin=Boolean(currentAdmin),replyCount=depth===0?Number(comment.reply_count||0):0,initial=firstReplies.length,commentId=esc(comment.id);
 const badge=ai?(comment.is_verified?verifiedBadge():""):(comment.is_admin||comment.is_verified?`${verifiedBadge()} <b>${UX().admin}</b>`:"");
 const moreText=left=>st.lang==="ar"?`عرض المزيد من الردود (${left})`:`Show more replies (${left})`;
  const replyControl=depth===0?`<button type="button" data-open-reply="${commentId}">${UX().reply}</button>`:"";
  const replyForm=depth===0?`<form class="cm-form post-comment-form reply-entry" data-reply-form="${commentId}" data-article-id="${esc(articleId)}" hidden><textarea name="content" maxlength="300" required placeholder="${UX().commentPlaceholder}"></textarea><button class="btn" type="submit">${UX().send}</button></form>`:"";
  return `<div class="cm ${depth?"cm-reply":""}" data-comment-id="${commentId}" data-depth="${depth}" data-reply-count="${replyCount}">${avatarMarkup(name,avatar)}<div class="b"><div class="h"><b>${esc(name)}</b> ${badge}<br><time datetime="${esc(comment.created_at)}">${new Date(comment.created_at).toLocaleString(st.lang==="ar"?"ar":"en",{dateStyle:"medium",timeStyle:"short"})}</time></div><div class="comment-content">${esc(comment.content)}</div><div class="comment-controls">${replyControl}${owner?`<button type="button" data-edit-comment="${commentId}">${UX().edit}</button>`:""}${owner||isAdmin?`<button type="button" data-delete-comment="${commentId}">${UX().delete}</button>`:""}</div>${replyCount||initial?`<div class="comment-replies">${firstReplies.map(reply=>commentNode(reply,articleId,depth+1)).join("")}</div><div class="reply-tools"><button type="button" data-load-replies="${commentId}" data-article-id="${esc(articleId)}" data-offset="${initial}" data-initial-offset="${initial}" ${replyCount<=initial?"hidden":""}>${moreText(Math.max(0,replyCount-initial))}</button><button type="button" data-hide-replies="${commentId}" hidden>${st.lang==="ar"?"عرض ردود أقل":"Show fewer replies"}</button></div>`:""}${replyForm}</div></div>`;
}
async function loadMoreComments(button){
  const root=button.closest("[data-post-comments]"),articleId=button.dataset.loadComments,offset=Number(button.dataset.offset)||0;
  if(!root||!articleId||button.disabled)return;
  button.disabled=true;
  try{await loadPostComments(articleId,root,{append:true,offset})}
  catch(error){console.error("Loading more comments failed:",error.message);toast(error.message||UX().error)}
  finally{if(button.isConnected)button.disabled=false}
}
async function loadMoreReplies(button){
 const parentId=button.dataset.loadReplies,articleId=button.dataset.articleId,offset=Number(button.dataset.offset)||0,thread=button.closest(".cm"),container=thread?.querySelector(":scope > .b > .comment-replies");
 if(!parentId||!articleId||!thread||!container)return;
 button.disabled=true;
 try{
  const {data,error}=await sb.rpc("wm_comment_replies_page",{p_parent_id:parentId,p_offset:offset,p_limit:3});
  if(error)throw error;
  const replies=data||[];
  container.insertAdjacentHTML("beforeend",replies.map(reply=>commentNode(reply,articleId,Number(thread.dataset.depth||0)+1)).join(""));
  const next=offset+replies.length,total=Number(replies[0]?.total_count??offset);
  button.dataset.offset=String(next);button.hidden=next>=total;
  button.textContent=st.lang==="ar"?`عرض المزيد من الردود (${Math.max(0,total-next)})`:`Show more replies (${Math.max(0,total-next)})`;
  const less=thread.querySelector(":scope > .b > .reply-tools [data-hide-replies]");
  if(less)less.hidden=next<=Number(button.dataset.initialOffset||0);
 }catch(error){toast(error.message||UX().error)}finally{button.disabled=false}
}
/* Public browsing stays open; only social interactions require a Supabase session. */
document.body.insertAdjacentHTML("beforeend",`<div id="wm-auth" hidden><div class="wm-dialog"><div class="wm-dialog-head"><div class="logo"><span class="brand-wordmark"><svg class="brand-z" viewBox="0 0 58 56" aria-hidden="true"><path d="M5 7h48L7 47h50"></path></svg><span class="brand-nm">MEDIA</span></span><img class="hm" src="hm-logo.svg" alt="HM"></div><button class="ib wm-close" aria-label="${UX().close}">✕</button></div><div id="wm-auth-content"></div></div></div><div id="wm-legal-view" hidden><section class="wm-legal-dialog" role="dialog" aria-modal="true" aria-labelledby="wm-legal-title"><button type="button" class="ib wm-legal-close" aria-label="${UX().close}">✕</button><article id="wm-legal-content"></article></section></div>`);
document.body.insertAdjacentHTML("beforeend",`<div id="wm-image-viewer" hidden role="dialog" aria-modal="true" aria-label="${st.lang==="ar"?"عرض الصورة":"Image viewer"}"><button type="button" class="ib" data-close-image-viewer aria-label="${UX().close}">✕</button><img alt=""></div>`);
const authBox=$("#wm-auth"),authContent=$("#wm-auth-content");
const legalBox=$("#wm-legal-view");
try{pendingInteraction=JSON.parse(sessionStorage.getItem("wm-pending-interaction")||"null")}catch{}
function rememberInteraction(value){pendingInteraction=value;try{if(value)sessionStorage.setItem("wm-pending-interaction",JSON.stringify(value));else sessionStorage.removeItem("wm-pending-interaction")}catch{}}
function openAuth(mode="signin"){
 authBox.hidden=false;
 if(mode==="choice"){
  authContent.innerHTML=`<h2>${UX().guest}</h2><p>${UX().signInPrompt}</p><div class="wm-auth-choices"><button type="button" class="btn" data-mode="signup">${UX().signUp}</button><button type="button" class="btn ghost" data-mode="signin">${UX().signIn}</button></div>`;
  return;
 }
 const signUp=mode==="signup",recovery=mode==="recovery";
 const legalLinks=`<div class="wm-legal-links"><button type="button" data-legal-open="terms">${UX().terms}</button><button type="button" data-legal-open="privacy">${UX().privacy}</button></div>`;
 authContent.innerHTML=`<h2>${recovery?(st.lang==="ar"?"تعيين كلمة مرور جديدة":"Set a new password"):signUp?UX().signUp:UX().signIn}</h2>${recovery?"":`<p>${UX().signInPrompt}</p>`}<form id="wm-auth-form"><input type="hidden" name="mode" value="${mode}">${signUp?`<label>${UX().name}<input name="name" autocomplete="name" maxlength="80" required></label>`:""}${recovery?"":`<label>${UX().email}<input name="email" type="email" autocomplete="email" maxlength="254" required></label>`}${passwordField("password",recovery?UX().newPassword:UX().password,signUp||recovery?"new-password":"current-password")}${signUp||recovery?passwordField("confirm",UX().confirm,"new-password"):""}${signUp?`<div class="wm-consent"><input id="wm-signup-consent" name="legal_consent" type="checkbox" required><div><label for="wm-signup-consent">${UX().acceptLegal}</label><div class="wm-legal-links"><button type="button" data-legal-open="terms">${UX().terms}</button><button type="button" data-legal-open="privacy">${UX().privacy}</button></div></div></div>`:""}<button class="btn" type="submit">${recovery?UX().save:signUp?UX().signUp:UX().signIn}</button></form>${recovery?"":`${!signUp?legalLinks:""}<div class="wm-auth-links"><button type="button" id="wm-auth-switch" data-mode="${signUp?"signin":"signup"}">${signUp?UX().signIn:UX().signUp}</button>${!signUp?`<button type="button" id="wm-forgot">${st.lang==="ar"?"نسيت كلمة المرور؟":"Forgot password?"}</button>`:""}</div>`}`;
}
function passwordIcon(visible){
 return `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>${visible?'<path d="m3 3 18 18"/>':""}</svg>`;
}
function passwordField(name,label,autocomplete){
 return `<label>${label}<span class="password-field"><input name="${name}" type="password" autocomplete="${autocomplete}" minlength="8" required><button class="password-toggle" type="button" data-password-toggle aria-label="${UX().showPassword}" aria-pressed="false">${passwordIcon(false)}</button></span></label>`;
}
function openLegalView(documentType){
 const type=documentType==="privacy"?"privacy":"terms",copy=LEGAL[st.lang]?.[type]||LEGAL.ar[type];
 legalBox.hidden=false;
 $("#wm-legal-content").innerHTML=`<h2 id="wm-legal-title">${copy.title}</h2><p class="wm-legal-version">${st.lang==="ar"?"الإصدار":"Version"} ${esc(legalVersion)}</p>${copy.sections.map(([title,content])=>`<section><h3>${esc(title)}</h3><p>${esc(content.replaceAll("Z MEDIA","Z MEDIA"))}</p></section>`).join("")}<button type="button" class="btn wm-legal-back">${UX().close}</button>`;
}
function openProfile(section=profileTab){
 if(!currentUser)return;
 profileTab=section;
 authBox.hidden=false;
 authContent.innerHTML=`<h2>${UX().profile} ${currentAdmin?verifiedBadge()+` <b>${UX().admin}</b>`:""}</h2><div class="profile-summary">${avatarMarkup(currentProfile?.display_name||UX().defaultAvatar,currentProfile?.avatar_path)}<div><b>${esc(currentProfile?.display_name||"")}</b><p>${esc(currentUser.email||currentUser.phone||"")}</p><small>${new Date(currentUser.created_at).toLocaleDateString(st.lang==="ar"?"ar":"en")}</small></div></div>${currentAdmin?`<a class="btn wm-admin-link" href="admin.html">${UX().adminPanel}</a>`:""}<nav class="wm-profile-tabs" aria-label="${UX().profile}"><button type="button" data-profile-tab="posts" class="${section==="posts"?"active":""}">${UX().posts}</button><button type="button" data-profile-tab="liked" class="${section==="liked"?"active":""}">${UX().likedPosts}</button><button type="button" data-profile-tab="saved" class="${section==="saved"?"active":""}">${UX().savedPosts}</button><button type="button" data-profile-tab="settings" class="${section==="settings"?"active":""}">${UX().accountSettings}</button></nav><div id="wm-profile-content"></div><button class="btn ghost" id="wm-signout">${UX().signOut}</button>`;
 loadProfileSection();
}
function profileArticleList(items,emptyText){
 if(!items.length)return `<p class="empty">${emptyText}</p>`;
 return `<div class="wm-profile-posts">${items.map(article=>`<button type="button" class="wm-profile-post" data-profile-article="${esc(article.id)}">${article.img?`<img src="${esc(article.img)}" alt="" loading="lazy">`:""}<span>${esc(article.title)}</span></button>`).join("")}</div>`;
}
function loadProfileSection(){
 const root=$("#wm-profile-content");if(!root)return;
 const section=profileTab;
 root.innerHTML=`<p class="empty">${st.lang==="ar"?"جارٍ التحميل…":"Loading…"}</p>`;
 if(section==="settings"){
  root.innerHTML=`<label>${UX().name}<input id="wm-profile-name" maxlength="80" value="${esc(currentProfile?.display_name||"")}"></label><label class="wm-file-picker"><span class="wm-file-picker-icon" aria-hidden="true">＋</span><span>${st.lang==="ar"?"إضافة صورة":"Add image"} · ${UX().avatar}</span><input id="wm-avatar" type="file" accept="image/png,image/jpeg,image/webp,image/gif"></label><img class="wm-avatar-preview" src="${avatarPreviewUrl?esc(avatarPreviewUrl):esc(avatarUrl(currentProfile?.avatar_path))}" alt="" ${avatarPreviewUrl||currentProfile?.avatar_path?"":"hidden"}><button class="btn ghost" type="button" data-cancel-avatar hidden>${st.lang==="ar"?"إلغاء الصورة المحددة":"Cancel selected image"}</button><button class="btn" id="wm-profile-save">${UX().save}</button><form id="wm-email-form"><h3>${UX().changeEmail}</h3><label>${UX().newEmail}<input name="email" type="email" autocomplete="email" maxlength="254" required></label><p class="wm-profile-hint">${UX().emailVerification}</p><button class="btn" type="submit">${UX().changeEmail}</button></form><form id="wm-password-form"><h3>${UX().changePassword}</h3>${passwordField("password",UX().newPassword,"new-password")}${passwordField("confirm",UX().confirm,"new-password")}<button class="btn" type="submit">${UX().changePassword}</button></form>`;
  return;
 }
 if(section==="liked"){root.innerHTML=profileArticleList(A.filter(article=>article.liked),UX().noLikedPosts);return}
 if(section==="saved"){root.innerHTML=profileArticleList(A.filter(article=>savedArticleIds.has(article.id)),UX().noSavedPosts);return}
 root.innerHTML=profileArticleList(A.filter(article=>article.author_id===currentUser?.id),UX().noPosts);
}
async function syncAccount(session){
 currentUser=session?.user||null;currentProfile=null;currentAdmin=null;currentLegalConsent=null;savedArticleIds.clear();
 if(currentUser){
  let profileResult=await sb.from("wm_profiles").select("display_name,avatar_path,created_at").eq("user_id",currentUser.id).maybeSingle();
  if(!profileResult.error&&!profileResult.data){
   const {error}=await sb.rpc("wm_ensure_profile");
   if(error)toast(error.message);
   else profileResult=await sb.from("wm_profiles").select("display_name,avatar_path,created_at").eq("user_id",currentUser.id).maybeSingle();
  }
  const [adminResult,consentResult]=await Promise.all([
   sb.from("wm_admins").select("user_id,display_name,avatar_path").eq("user_id",currentUser.id).maybeSingle(),
   sb.from("wm_legal_consents").select("terms_accepted_at,privacy_accepted_at,legal_version").eq("user_id",currentUser.id).maybeSingle()
  ]);
  if(profileResult.error||adminResult.error||consentResult.error)toast((profileResult.error||adminResult.error||consentResult.error).message);
  currentProfile=profileResult.data;currentAdmin=adminResult.data;currentLegalConsent=consentResult.data;
 }
 text();
}
function hasCurrentLegalConsent(){
 return Boolean(currentLegalConsent?.terms_accepted_at&&currentLegalConsent?.privacy_accepted_at&&currentLegalConsent?.legal_version===legalVersion);
}
function openConsentRequired(){
 authBox.hidden=false;
 authContent.innerHTML=`<h2>${UX().updatedLegal}</h2><p>${st.lang==="ar"?"الإصدار الحالي":"Current version"}: ${esc(legalVersion)}</p><div class="wm-legal-links"><button type="button" data-legal-open="terms">${UX().terms}</button><button type="button" data-legal-open="privacy">${UX().privacy}</button></div><form id="wm-consent-form"><label class="wm-consent"><input name="legal_consent" type="checkbox" required><span>${UX().acceptLegal}</span></label><button class="btn" type="submit">${UX().continue}</button></form><button class="btn ghost" id="wm-signout">${UX().signOut}</button>`;
}
async function ensureLegalConsent(){
 if(!currentUser||hasCurrentLegalConsent())return true;
 openConsentRequired();return false;
}
async function saveLegalConsent(){
 if(!currentUser)throw new Error(UX().authRequired);
 const {error}=await sb.rpc("wm_accept_legal",{p_version:legalVersion});
 if(error)throw error;
 const acceptedAt=new Date().toISOString();
 currentLegalConsent={terms_accepted_at:acceptedAt,privacy_accepted_at:acceptedAt,legal_version:legalVersion};
}
function requireAuth(kind,articleId,content="",parentId=null){rememberInteraction({kind,articleId,content,parentId});openAuth("signin")}
function sanitizeComment(content){return String(content??"").normalize("NFC").replace(/\u0000/g,"").trim()}
async function submitPostComment(articleId,content,parentId=null,targetRoot=null,form=null){
 const value=sanitizeComment(content);
 if(!value||value.length>300){toast(UX().error);return false}
 const requestKey=JSON.stringify([currentUser?.id||"",articleId,parentId||"",value]);
 if(pendingCommentKeys.has(requestKey)){toast(COMMENT_TEXT[st.lang].duplicate);return false}
 pendingCommentKeys.add(requestKey);
 const submitButton=form?.querySelector('button[type="submit"]');
 if(form){form.dataset.submitting="true";if(submitButton)submitButton.disabled=true}
 let root=targetRoot?.isConnected?targetRoot:document.querySelector(`.card[data-id="${CSS.escape(articleId)}"] [data-post-comments]`)||$(`#reader [data-post-comments="${CSS.escape(articleId)}"]`),optimisticId="",optimisticNode=null,parentNode=null,replyOffset=0,previousRootOffset=0,previousRootTotal=0,didOptimisticWrite=false;
 try{
  const {data:authData,error:authError}=await sb.auth.getSession();
  if(authError)throw authError;
  const session=authData.session;
  if(!session?.user){currentUser=null;requireAuth("comment",articleId,value,parentId);return false}
  if(currentUser?.id!==session.user.id)await syncAccount(session);
  if(!hasCurrentLegalConsent()){rememberInteraction({kind:"comment",articleId,content:value,parentId});openConsentRequired();return false}
  const authorId=session.user.id,displayName=currentProfile?.display_name||session.user.email||UX().defaultAvatar,avatarPath=currentProfile?.avatar_path||null;
  if(!root)throw new Error("تعذر العثور على منطقة التعليقات لهذا الخبر.");
  if(root.hidden)setPostCommentsOpen(root,true);
  if(root){const pendingLoad=commentLoadPromises.get(root);if(pendingLoad)await pendingLoad.promise}
  if(form){
   if(form.dataset.requestContent!==value||!form.dataset.requestId){form.dataset.requestContent=value;form.dataset.requestId=crypto.randomUUID()}
   optimisticId=form.dataset.requestId;
  }else optimisticId=crypto.randomUUID();
  const optimistic={id:optimisticId,article_id:articleId,author_id:authorId,content:value,created_at:new Date().toISOString(),display_name:displayName,avatar_path:avatarPath,is_admin:Boolean(currentAdmin),reply_count:0};
  if(root?.isConnected){
   if(parentId){
    parentNode=root.querySelector(`[data-comment-id="${CSS.escape(parentId)}"]`);
    if(!parentNode)throw new Error("تعذر العثور على التعليق الأصلي للرد.");
    let replies=parentNode.querySelector(":scope > .b > .comment-replies");
    if(!replies){replies=document.createElement("div");replies.className="comment-replies";parentNode.querySelector(":scope > .b > .comment-controls")?.after(replies)}
    replies.insertAdjacentHTML("beforeend",commentNode(optimistic,articleId,1));
    optimisticNode=replies.querySelector(`[data-comment-id="${CSS.escape(optimisticId)}"]`);
    didOptimisticWrite=true;
    const total=Number(parentNode.dataset.replyCount||0)+1,more=parentNode.querySelector(":scope > .b > .reply-tools [data-load-replies]");
    parentNode.dataset.replyCount=String(total);
    if(more){replyOffset=Number(more.dataset.offset||0);more.dataset.offset=String(replyOffset+1);more.hidden=replyOffset+1>=total;more.textContent=st.lang==="ar"?`عرض المزيد من الردود (${Math.max(0,total-replyOffset-1)})`:`Show more replies (${Math.max(0,total-replyOffset-1)})`}
   }else{
    const list=root.querySelector(".post-comment-list");
    if(list){list.querySelector(".empty")?.remove();list.insertAdjacentHTML("afterbegin",commentNode(optimistic,articleId,0));optimisticNode=list.querySelector(`[data-comment-id="${CSS.escape(optimisticId)}"]`)}
    didOptimisticWrite=true;
    previousRootTotal=Number(root.dataset.commentsTotal||0);previousRootOffset=Number(root.dataset.commentsOffset||0);
    const total=previousRootTotal+1,offset=previousRootOffset+1;
    root.dataset.commentsTotal=String(total);root.dataset.commentsOffset=String(offset);
    const more=root.querySelector("[data-load-comments]");
    if(more){more.dataset.offset=String(offset);more.textContent=`${COMMENT_TEXT[st.lang].more} (${Math.max(0,total-offset)})`;more.hidden=offset>=total}
   }
  }
  newsStats[articleId]={...(newsStats[articleId]||{id:articleId,like_count:0}),id:articleId,comment_count:(Number(newsStats[articleId]?.comment_count)||0)+1};
  updateActionCounts(articleId);
  const {data,error}=await sb.from("wm_news_comments").upsert({id:optimisticId,article_id:articleId,author_id:authorId,parent_id:parentId,content:value},{onConflict:"id"}).select("id,article_id,author_id,parent_id,content,created_at").single();
  if(error)throw error;
  if(optimisticNode?.isConnected){
   optimisticNode.outerHTML=commentNode({...data,display_name:displayName,avatar_path:avatarPath,is_admin:Boolean(currentAdmin),reply_count:0},articleId,parentId?1:0);
  }
  const {data:stats,error:statsError}=await sb.from("wm_news_stats").select("id,comment_count,like_count").eq("id",articleId).maybeSingle();
  if(statsError)console.error("Comment saved but its statistics could not be refreshed:",statsError.message);
  else if(stats)newsStats[articleId]=stats;
  updateActionCounts(articleId);rememberInteraction(null);
  if(form){delete form.dataset.requestId;delete form.dataset.requestContent}
  toast(st.lang==="ar"?"تم نشر التعليق.":"Comment posted.");return true;
 }catch(error){
  if(didOptimisticWrite)optimisticNode?.remove();
  newsStats[articleId]={...(newsStats[articleId]||{id:articleId,like_count:0}),id:articleId,comment_count:Math.max(0,(Number(newsStats[articleId]?.comment_count)||0)-1)};
  if(didOptimisticWrite&&root&&!parentId){root.dataset.commentsTotal=String(previousRootTotal);root.dataset.commentsOffset=String(previousRootOffset);const more=root.querySelector("[data-load-comments]");if(more){more.dataset.offset=String(previousRootOffset);more.hidden=previousRootTotal<=previousRootOffset;more.textContent=`${COMMENT_TEXT[st.lang].more} (${Math.max(0,previousRootTotal-previousRootOffset)})`}}
  if(didOptimisticWrite&&parentNode){parentNode.dataset.replyCount=String(Math.max(0,Number(parentNode.dataset.replyCount||0)-1));const more=parentNode.querySelector(":scope > .b > .reply-tools [data-load-replies]");if(more){more.dataset.offset=String(replyOffset);more.hidden=replyOffset>=Number(parentNode.dataset.replyCount);more.textContent=st.lang==="ar"?`عرض المزيد من الردود (${Math.max(0,Number(parentNode.dataset.replyCount)-replyOffset)})`:`Show more replies (${Math.max(0,Number(parentNode.dataset.replyCount)-replyOffset)})`}}
  updateActionCounts(articleId);console.error("Comment submission failed:",{code:error?.code,message:error?.message||String(error),details:error?.details,hint:error?.hint,status:error?.status});toast(COMMENT_TEXT[st.lang].failed);return false;
 }finally{
  pendingCommentKeys.delete(requestKey);
  if(form){delete form.dataset.submitting;if(submitButton)submitButton.disabled=false}
 }
}
async function resumePendingInteraction(){
 if(!currentUser||!pendingInteraction)return;
 const pending=pendingInteraction;rememberInteraction(null);
 if(pending.kind==="like"){await toggleLike(pending.articleId);return}
 if(pending.kind==="save"){await toggleSavedPost(pending.articleId);return}
 if(pending.kind==="comment"){
  if(pending.content){
   const inlineRoot=[...document.querySelectorAll(".card [data-post-comments]")].find(root=>root.dataset.postComments===pending.articleId&&!root.hidden);
   await submitPostComment(pending.articleId,pending.content,pending.parentId||null,inlineRoot||null);
  }
  else openReader(pending.articleId,pending.parentId?{focusReply:pending.parentId}:{focusComment:true});
 }
}
document.addEventListener("click",async e=>{
 if(e.target.closest("#news-load-more")){await loadMoreNews();return}
 if(e.target.closest("[data-close-image-viewer]")||e.target.id==="wm-image-viewer"){closeImageViewer();return}
 const closeComments=e.target.closest("[data-close-comments]");
 if(closeComments){const root=closeComments.closest(".post-comments");if(root)setPostCommentsOpen(root,false);return}
 const loadReplies=e.target.closest("[data-load-replies]");
 if(loadReplies){await loadMoreReplies(loadReplies);return}
 const loadComments=e.target.closest("[data-load-comments]");
 if(loadComments){await loadMoreComments(loadComments);return}
 const hideReplies=e.target.closest("[data-hide-replies]");
 if(hideReplies){
  const thread=hideReplies.closest(".cm"),more=thread?.querySelector(":scope > .b > .reply-tools [data-load-replies]"),container=thread?.querySelector(":scope > .b > .comment-replies");
  if(thread&&more&&container){const keep=Number(more.dataset.initialOffset||0);[...container.children].filter(child=>child.classList.contains("cm")).slice(keep).forEach(child=>child.remove());more.dataset.offset=String(keep);more.hidden=Number(more.dataset.initialOffset||0)>=Number(thread.dataset.replyCount||0);hideReplies.hidden=true}
  return;
 }
 const openReply=e.target.closest("[data-open-reply]");
 if(openReply){
  const thread=openReply.closest(".cm"),form=thread?.querySelector(":scope > .b > .reply-entry"),parentId=openReply.dataset.openReply,section=openReply.closest(".post-comments");
  if(!form||!section)return;
  if(!currentUser){requireAuth("comment",section.dataset.postComments,"",parentId);return}
  if(!hasCurrentLegalConsent()){rememberInteraction({kind:"comment",articleId:section.dataset.postComments,parentId});openConsentRequired();return}
  form.hidden=!form.hidden;if(!form.hidden)form.querySelector("textarea")?.focus({preventScroll:true});return;
 }
 const language=e.target.closest("[data-language]")?.dataset.language;
 if(language){st.lang=language;save();text();$("#language-menu").hidden=true;$("#lang").setAttribute("aria-expanded","false");if(!authBox.hidden){if(currentUser){if(hasCurrentLegalConsent())openProfile();else openConsentRequired()}else openAuth("signin")}if(!legalBox.hidden)openLegalView($("#wm-legal-content").dataset.document||"terms");return}
 const legalOpen=e.target.closest("[data-legal-open]");
 if(legalOpen){openLegalView(legalOpen.dataset.legalOpen);$("#wm-legal-content").dataset.document=legalOpen.dataset.legalOpen;return}
 if(e.target.closest(".wm-legal-close,.wm-legal-back")||e.target===legalBox){legalBox.hidden=true;return}
 const category=e.target.closest("[data-filter-category]");
 if(category){newsCategory=category.dataset.filterCategory;$("#news-category").value=newsCategory;text();$("#category-menu").hidden=true;$("#category-trigger").setAttribute("aria-expanded","false");return}
 if(e.target.closest("#category-trigger")){const menu=$("#category-menu"),open=menu.hidden;menu.hidden=!open;$("#category-trigger").setAttribute("aria-expanded",String(open));return}
 if(!e.target.closest(".language-control")){$("#language-menu").hidden=true;$("#lang").setAttribute("aria-expanded","false")}
 if(!e.target.closest(".category-picker")){$("#category-menu").hidden=true;$("#category-trigger").setAttribute("aria-expanded","false")}
 if(e.target.closest("#account")){if(currentUser){if(hasCurrentLegalConsent())openProfile();else openConsentRequired()}else openAuth("choice");return}
 const profileTabButton=e.target.closest("[data-profile-tab]");
 if(profileTabButton){openProfile(profileTabButton.dataset.profileTab);return}
 const profileArticle=e.target.closest("[data-profile-article]");
 if(profileArticle){authBox.hidden=true;openReader(profileArticle.dataset.profileArticle);return}
 if(e.target.closest(".wm-close")||e.target===authBox){if(currentUser&&!hasCurrentLegalConsent()){openConsentRequired();return}authBox.hidden=true;return}
 const switchAuth=e.target.closest("#wm-auth-switch,[data-mode]");if(switchAuth){openAuth(switchAuth.dataset.mode);return}
 if(e.target.closest("#wm-forgot")){
  const email=authContent.querySelector('[name="email"]')?.value.trim();
  if(!email){toast(st.lang==="ar"?"أدخل بريدك الإلكتروني أولاً.":"Enter your email first.");return}
  const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:new URL(location.pathname,location.origin).href});
  toast(error?authErrorText(error):UX().resetSent);return;
 }
 const passToggle=e.target.closest("[data-password-toggle]");
 if(passToggle){const input=passToggle.parentElement.querySelector("input"),visible=input.type==="password";input.type=visible?"text":"password";passToggle.innerHTML=passwordIcon(visible);passToggle.setAttribute("aria-label",visible?UX().hidePassword:UX().showPassword);passToggle.setAttribute("aria-pressed",String(visible));return}
 if(e.target.closest("#wm-signout")){const {error}=await sb.auth.signOut();if(error)toast(error.message);else{authBox.hidden=true;await syncAccount(null)}return}
 if(e.target.closest("[data-cancel-avatar]")){
  const input=$("#wm-avatar"),preview=$(".wm-avatar-preview");input.value="";
  if(avatarPreviewUrl)URL.revokeObjectURL(avatarPreviewUrl);avatarPreviewUrl=null;
  preview.src=avatarUrl(currentProfile?.avatar_path);preview.hidden=!currentProfile?.avatar_path;
  e.target.closest("[data-cancel-avatar]").hidden=true;return;
 }
 if(e.target.closest("#wm-profile-save")){
  const display_name=$("#wm-profile-name").value.trim();if(!display_name){toast(UX().error);return}
  const previousAvatar=currentProfile?.avatar_path||null;let avatar_path=previousAvatar;const file=$("#wm-avatar").files[0];
  if(file){if(!/^image\/(jpeg|png|webp|gif)$/.test(file.type)||file.size>5*1024*1024){toast(UX().uploadError);return}
   try{
    const optimized=await window.wmOptimizeImage(file),extension=optimized.type==="image/webp"?"webp":({"image/jpeg":"jpg","image/png":"png","image/gif":"gif"}[optimized.type]);
    avatar_path=`avatars/${currentUser.id}/${crypto.randomUUID()}.${extension}`;
    await window.wmUploadFile(sb,optimized,avatar_path,{supabaseUrl:SUPABASE_URL,publishableKey:SUPABASE_KEY});
   }catch(error){toast(error.message||UX().uploadError);return}
  }
  const {error}=await sb.from("wm_profiles").update({display_name,avatar_path}).eq("user_id",currentUser.id);
  if(error){let message=error.message;if(file&&avatar_path!==previousAvatar){const cleanup=await sb.storage.from("wm-media").remove([avatar_path]);if(cleanup.error)message+=` (${cleanup.error.message})`}toast(message);return}
  if(currentAdmin){
   const adminUpdate=await sb.from("wm_admins").update({display_name,avatar_path}).eq("user_id",currentUser.id);
   if(adminUpdate.error){const rollback=await sb.from("wm_profiles").update({display_name:currentProfile.display_name,avatar_path:previousAvatar}).eq("user_id",currentUser.id);let message=adminUpdate.error.message;if(rollback.error)message+=` (${rollback.error.message})`;if(file&&avatar_path!==previousAvatar){const cleanup=await sb.storage.from("wm-media").remove([avatar_path]);if(cleanup.error)message+=` (${cleanup.error.message})`}toast(message);return}
   currentAdmin={...currentAdmin,display_name,avatar_path};
  }
  currentProfile={...currentProfile,display_name,avatar_path};
  if(previousAvatar&&avatar_path!==previousAvatar){const cleanup=await sb.storage.from("wm-media").remove([previousAvatar]);if(cleanup.error)toast(`${UX().profileSaved} (${cleanup.error.message})`);else toast(UX().profileSaved)}else toast(UX().profileSaved);
  if(avatarPreviewUrl){URL.revokeObjectURL(avatarPreviewUrl);avatarPreviewUrl=null}
  openProfile();text();return;
 }
 const imageView=e.target.closest("[data-image-view]");
 if(imageView){e.preventDefault();e.stopPropagation();const article=imageView.closest("[data-id]")?A.find(item=>item.id===imageView.closest("[data-id]").dataset.id):A.find(item=>item.image_path===imageView.dataset.imageView||item.extraImages?.includes(imageView.dataset.imageView));openImageViewer(imageView.dataset.imageView,article?.title||"");return}
 const imageDownload=e.target.closest("[data-image-download]");
 if(imageDownload){e.preventDefault();e.stopPropagation();await downloadArticleImage(imageDownload.dataset.imageDownload,imageDownload);return}
 const savePost=e.target.closest("[data-save-post]");
 if(savePost){e.preventDefault();e.stopPropagation();if(currentUser)await toggleSavedPost(savePost.dataset.savePost);else requireAuth("save",savePost.dataset.savePost);return}
 const like=e.target.closest("[data-like]");
 if(like){e.preventDefault();e.stopPropagation();if(currentUser)await toggleLike(like.dataset.like);else requireAuth("like",like.dataset.like);return}
 const comments=e.target.closest("[data-comments]");
 if(comments){
  e.preventDefault();e.stopPropagation();
  const root=comments.closest(".card")?.querySelector(".post-comments")||comments.closest("#reader")?.querySelector(".post-comments");
  if(root){setPostCommentsOpen(root,root.hidden);return}
  toast(UX().error);
  return;
 }
 const editComment=e.target.closest("[data-edit-comment]");
 if(editComment){
  const root=editComment.closest(".post-comments"),comment=editComment.closest(".cm"),content=prompt(UX().edit,comment?.querySelector(".comment-content")?.textContent||"");
  if(content===null)return;const value=content.trim(),id=editComment.dataset.editComment;
  if(!value||value.length>300){toast(UX().error);return}
  if(pendingCommentActions.has(id))return;
  pendingCommentActions.add(id);editComment.disabled=true;
  try{
   const {error}=await sb.from("wm_news_comments").update({content:value}).eq("id",id).eq("author_id",currentUser.id);
   if(error)throw error;
   comment.querySelector(".comment-content").textContent=value;
   await loadPostComments(root.dataset.postComments,root,{refresh:true});toast(UX().commentUpdated);
  }catch(error){console.error("Updating comment failed:",error.message);toast(COMMENT_TEXT[st.lang].editFailed)}
  finally{pendingCommentActions.delete(id);if(editComment.isConnected)editComment.disabled=false}
  return;
 }
 const deleteComment=e.target.closest("[data-delete-comment]");
 if(deleteComment){
  if(!confirm(`${UX().delete}?`))return;
  const root=deleteComment.closest(".post-comments"),articleId=root.dataset.postComments,commentId=deleteComment.dataset.deleteComment;
  if(pendingCommentActions.has(commentId))return;
  pendingCommentActions.add(commentId);deleteComment.disabled=true;
  try{
   const {error}=await sb.from("wm_news_comments").delete().eq("id",commentId);
   if(error)throw error;
   deleteComment.closest(".cm")?.remove();
   try{
    const {data,error:statsError}=await sb.from("wm_news_stats").select("id,comment_count,like_count").eq("id",articleId).maybeSingle();
    if(statsError)throw statsError;
    newsStats[articleId]=data||{id:articleId,comment_count:0,like_count:0};
   }catch(error){console.error("Refreshing comment statistics failed after deletion:",error.message)}
   await loadPostComments(articleId,root,{refresh:true});updateActionCounts(articleId);toast(UX().commentDeleted);
  }catch(error){console.error("Deleting comment failed:",error.message);toast(COMMENT_TEXT[st.lang].deleteFailed)}
  finally{pendingCommentActions.delete(commentId);if(deleteComment.isConnected)deleteComment.disabled=false}
  return;
 }
 const copyShare=e.target.closest("[data-copy-share]");
 if(copyShare){e.preventDefault();e.stopPropagation();await copyArticleLink(copyShare.dataset.copyShare);return}
 const share=e.target.closest("[data-share]");if(share){e.preventDefault();e.stopPropagation();shareArticle(share.dataset.share);return}
});
authBox.addEventListener("submit",async e=>{
 if(e.target.id==="wm-consent-form"){
  e.preventDefault();
  if(new FormData(e.target).get("legal_consent")!=="on"){toast(UX().consentRequired);return}
  try{await saveLegalConsent();legalBox.hidden=true;authBox.hidden=true;toast(UX().legalSaved);await resumePendingInteraction()}
  catch(error){toast(error.message||UX().error);openConsentRequired()}
  return;
 }
 if(e.target.id==="wm-email-form"){
  e.preventDefault();const email=String(new FormData(e.target).get("email")||"").trim();
  if(!email||email.toLowerCase()===String(currentUser?.email||"").toLowerCase()){toast(UX().authError);return}
  const {error}=await sb.auth.updateUser({email},{emailRedirectTo:new URL(location.pathname,location.origin).href});
  toast(error?authErrorText(error):UX().emailChanged);return;
 }
 if(e.target.id==="wm-password-form"){
  e.preventDefault();const data=new FormData(e.target),password=String(data.get("password")||"");
  if(password.length<8||password!==String(data.get("confirm")||"")){toast(UX().authError);return}
  const {error}=await sb.auth.updateUser({password});if(error){toast(authErrorText(error));return}
  e.target.reset();toast(UX().passwordChanged);return;
 }
 if(e.target.id!=="wm-auth-form")return;e.preventDefault();
 const data=new FormData(e.target),email=String(data.get("email")||"").trim(),password=String(data.get("password")||""),mode=String(data.get("mode")||"signin"),signUp=mode==="signup";
 if(password.length<8){toast(UX().authError);return}
 if(mode==="recovery"){
  if(password!==String(data.get("confirm")||"")){toast(UX().authError);return}
  const {error}=await sb.auth.updateUser({password});if(error){toast(authErrorText(error));return}
  authBox.hidden=true;toast(UX().passwordChanged);if(currentUser)openProfile("settings");return;
 }
 if(!email){toast(UX().authError);return}
 let result;
 if(signUp){
  const name=String(data.get("name")||"").trim(),confirmPassword=String(data.get("confirm")||"");
  if(!name||name.length>80||password!==confirmPassword){toast(UX().authError);return}
  if(data.get("legal_consent")!=="on"){toast(UX().consentRequired);return}
  result=await sb.auth.signUp({email,password,options:{data:{display_name:name,legal_consent:true,legal_version:legalVersion},emailRedirectTo:location.origin+location.pathname}});
  if(result.error){toast(authErrorText(result.error));return}
  if(!result.data.session){toast(UX().verifyEmail);openAuth("signin");return}
  toast(UX().registered);
 }else{
  result=await sb.auth.signInWithPassword({email,password});
  if(result.error){toast(authErrorText(result.error));return}
 }
 await syncAccount(result.data.session);await loadNews();
 if(signUp){try{await saveLegalConsent();await syncAccount(result.data.session)}catch(error){toast(error.message||UX().error);openConsentRequired();return}}
 if(!await ensureLegalConsent())return;
 authBox.hidden=true;if(!signUp)toast(UX().loginSuccess);animateBrand();
 const hadPendingInteraction=Boolean(pendingInteraction);
 await resumePendingInteraction();
 if(!hadPendingInteraction)openProfile();
});
sb.auth.onAuthStateChange((event,session)=>setTimeout(async()=>{const previous=currentUser?.id;await syncAccount(session);if(event==="PASSWORD_RECOVERY"){openAuth("recovery");return}if(previous!==session?.user?.id){await loadNews();if(session?.user&&!await ensureLegalConsent())return;if(!session)authBox.hidden=true;await resumePendingInteraction()}},0));
authBox.addEventListener("change",()=>{const input=$("#wm-avatar"),file=input?.files[0];if(!file)return;if(!/^image\/(jpeg|png|webp|gif)$/.test(file.type)||file.size>5*1024*1024){toast(UX().uploadError);input.value="";return}if(avatarPreviewUrl)URL.revokeObjectURL(avatarPreviewUrl);avatarPreviewUrl=URL.createObjectURL(file);const img=$(".wm-avatar-preview"),cancel=authContent.querySelector("[data-cancel-avatar]");if(img){img.src=avatarPreviewUrl;img.hidden=false}if(cancel)cancel.hidden=false});
/* settings */
const toast=m=>{const t=$("#toast");t.textContent=m;t.classList.add("on");setTimeout(()=>t.classList.remove("on"),1800)};
function animateBrand(){
 document.querySelectorAll(".brand-wordmark").forEach(element=>{
  element.classList.remove("login-success");
  void element.offsetWidth;
  element.classList.add("login-success");
  setTimeout(()=>element.classList.remove("login-success"),1000);
 });
}
$("#gear").onclick=()=>$("#panel").classList.add("open");$("#x").onclick=()=>$("#panel").classList.remove("open");
$("#lang").onclick=()=>{const menu=$("#language-menu"),open=menu.hidden;menu.hidden=!open;$("#lang").setAttribute("aria-expanded",String(open))};
$("#ths").onclick=e=>{const k=e.target.dataset.k;if(!k)return;st.theme=k;st.p=TH[k][0];st.s=TH[k][1];save();paint();text();buildMap()};
$("#p1").oninput=e=>{st.p=e.target.value;save();paint()};$("#p2").oninput=e=>{st.s=e.target.value;save();paint()};
$("#t3").onchange=e=>{st.d3=e.target.checked;save();paint()};$("#tf").onchange=e=>{st.fx=e.target.checked;save();paint()};
$("#rs").onclick=()=>{st={lang:st.lang,theme:"red",p:TH.red[0],s:TH.red[1],d3:true,fx:true};save();paint();text();toast(L().saved)};
/* globe: orthographic projection, graticule + news hubs + moving arcs */
const cv=$("#globe"),g=cv.getContext("2d");let W,H,rot=0,globeFrame=0,lastGlobeFrame=0;
const prefersReducedMotion=matchMedia("(prefers-reduced-motion: reduce)").matches;
const lowPowerDevice=(navigator.hardwareConcurrency&&navigator.hardwareConcurrency<=4)||(navigator.deviceMemory&&navigator.deviceMemory<=2)||navigator.connection?.saveData===true;
const hoverPointer=matchMedia("(hover: hover) and (pointer: fine)").matches;
if(lowPowerDevice||prefersReducedMotion)R.classList.add("low-power");
const hubs=[[40.7,-74],[51.5,-.1],[25.2,55.3],[35.7,139.7],[-33.9,151.2],[30,31.2],[-23.5,-46.6],[28.6,77.2],[55.7,37.6],[1.35,103.8]];
const arcs=[[0,1],[1,2],[2,3],[3,4],[5,1],[0,6],[7,9],[8,1]];
function rs(){const d=Math.min(devicePixelRatio||1,innerWidth<700?1:1.5);W=cv.width=innerWidth*d;H=cv.height=innerHeight*d;syncGlobeAnimation()}
addEventListener("resize",rs);rs();
function pr(lat,lon,r,cx,cy){const la=lat*Math.PI/180,lo=lon*Math.PI/180+rot,x=Math.cos(la)*Math.sin(lo),y=Math.sin(la),z=Math.cos(la)*Math.cos(lo);return{x:cx+x*r,y:cy-y*r,z}}
function draw(timestamp=performance.now()){
 globeFrame=0;if(!st.d3||document.hidden)return;
 const animate=st.fx&&!prefersReducedMotion&&!lowPowerDevice;
 if(animate&&timestamp-lastGlobeFrame<1000/30){globeFrame=requestAnimationFrame(draw);return}
 lastGlobeFrame=timestamp;
 {const r=Math.min(W,H)*(W<H?.46:.42),cx=W*(W<H?.5:(R.dir==="rtl"?.3:.7)),cy=H*(W<H?.3:.45),col=getComputedStyle(R).getPropertyValue("--p").trim()||"#ff2a2a";
 g.clearRect(0,0,W,H);
 const gr=g.createRadialGradient(cx,cy,r*.2,cx,cy,r*1.15);gr.addColorStop(0,"rgba(0,0,0,0)");gr.addColorStop(.85,"rgba(0,0,0,0)");gr.addColorStop(1,col+"55");g.fillStyle=gr;g.beginPath();g.arc(cx,cy,r*1.15,0,7);g.fill();
 g.strokeStyle=col+"40";g.lineWidth=1;g.beginPath();g.arc(cx,cy,r,0,7);g.stroke();
 g.strokeStyle=col+"33";
 for(let la=-60;la<=60;la+=30){g.beginPath();let f=1;for(let lo=-180;lo<=180;lo+=6){const p=pr(la,lo,r,cx,cy);if(p.z<0){f=1;continue}f?g.moveTo(p.x,p.y):g.lineTo(p.x,p.y);f=0}g.stroke()}
 for(let lo=-180;lo<180;lo+=30){g.beginPath();let f=1;for(let la=-90;la<=90;la+=6){const p=pr(la,lo,r,cx,cy);if(p.z<0){f=1;continue}f?g.moveTo(p.x,p.y):g.lineTo(p.x,p.y);f=0}g.stroke()}
 if(animate){const t=Date.now()/1500;arcs.forEach(([a,b],i)=>{const A=hubs[a],B=hubs[b];g.strokeStyle=col+"aa";g.beginPath();let f=1,k=(t+i*.3)%1;for(let u=0;u<=1;u+=.04){if(u>k||u<k-.35)continue;const la=A[0]+(B[0]-A[0])*u,lo=A[1]+(B[1]-A[1])*u,p=pr(la,lo,r*(1+.12*Math.sin(Math.PI*u)),cx,cy);if(p.z<0){f=1;continue}f?g.moveTo(p.x,p.y):g.lineTo(p.x,p.y);f=0}g.stroke()})}
 hubs.forEach((h,i)=>{const p=pr(h[0],h[1],r,cx,cy);if(p.z<0)return;const s=3+(animate?Math.sin(Date.now()/400+i)*1.2:0);g.fillStyle=col;g.shadowColor=col;g.shadowBlur=animate?14:0;g.beginPath();g.arc(p.x,p.y,s*devicePixelRatio/1.3,0,7);g.fill();g.shadowBlur=0});
 if(animate)rot+=.0025}
 if(animate)globeFrame=requestAnimationFrame(draw)}
function syncGlobeAnimation(){
 const shouldRun=st.d3&&!lowPowerDevice&&!prefersReducedMotion&&!document.hidden;
 if(shouldRun&&!globeFrame)globeFrame=requestAnimationFrame(draw);
 else if(!shouldRun&&globeFrame){cancelAnimationFrame(globeFrame);globeFrame=0}
}
document.addEventListener("visibilitychange",syncGlobeAnimation);
let A=[];
function mapArticle(article){
 return {...article,cat:article.category_id,au:article.author_name,admin:publicAdmins.find(item=>item.user_id===article.author_id),aiAgent:publicAgents.find(item=>item.id===article.ai_agent_id),br:article.is_breaking,ts:Date.parse(article.published_at||article.created_at),views:article.view_count,img:article.image_path?avatarUrl(article.image_path):"",extraImages:article.extra_images||[],videos:(article.video_paths||[]).map(avatarUrl)};
}
async function loadNewsData(){
 const [articles,categories,admins,siteSettings,agents]=await Promise.all([
  sb.from("wm_news_articles").select(NEWS_COLUMNS).eq("status","published").order("published_at",{ascending:false,nullsFirst:false}).order("created_at",{ascending:false}).range(0,NEWS_PAGE_SIZE),
  sb.from("wm_categories").select("id,name_ar,name_en").order("position"),
  sb.from("wm_admins").select("user_id,display_name,avatar_path"),
  sb.from("wm_site_settings").select("theme,primary_color,secondary_color,legal_version").eq("id",1).maybeSingle(),
  sb.from("wm_ai_agents").select("id,display_name,avatar_path,is_verified").eq("is_active",true)
 ]);
 const failure=articles.error||categories.error||admins.error;if(failure){toast(failure.message);return}
 if(agents.error&&!/wm_ai_agents|does not exist/i.test(agents.error.message))toast(agents.error.message);
 if(siteSettings.error)toast(siteSettings.error.message);
 else if(siteSettings.data){st.theme=siteSettings.data.theme;st.p=siteSettings.data.primary_color;st.s=siteSettings.data.secondary_color;legalVersion=siteSettings.data.legal_version||"1.0";save();paint();if(!legalBox.hidden)openLegalView($("#wm-legal-content").dataset.document||"terms")}
 publicAdmins=admins.data||[];
 publicAgents=agents.error?[]:(agents.data||[]);
 categoryRows=categories.data||[];
 const articleRows=articles.data||[];
 A=articleRows.slice(0,NEWS_PAGE_SIZE).map(mapArticle);newsOffset=A.length;hasMoreNews=articleRows.length>NEWS_PAGE_SIZE;
 const articleIds=A.map(article=>article.id);
 const {data:stats,error:statsError}=articleIds.length
  ?await sb.from("wm_news_stats").select("id,comment_count,like_count").in("id",articleIds)
  :{data:[],error:null};
 if(statsError){toast(statsError.message);return}
 newsStats=Object.fromEntries((stats||[]).map(item=>[item.id,item]));
 savedArticleIds=new Set();
 if(currentUser&&A.length){
  const [likes,saved]=await Promise.all([
   sb.from("wm_news_likes").select("article_id").eq("user_id",currentUser.id).in("article_id",A.map(a=>a.id)),
   sb.from("wm_news_saved_posts").select("article_id").eq("user_id",currentUser.id).in("article_id",A.map(a=>a.id))
  ]);
  if(likes.error)toast(likes.error.message);else A.forEach(a=>a.liked=(likes.data||[]).some(row=>row.article_id===a.id));
  if(saved.error)toast(saved.error.message);else savedArticleIds=new Set((saved.data||[]).map(row=>row.article_id));
 }
 const target=new URLSearchParams(location.search).get("article");
 if(target&&!A.some(article=>article.id===target)){
  const {data:article,error}=await sb.from("wm_news_articles").select("*").eq("id",target).eq("status","published").maybeSingle();
  if(error)toast(error.message);
  else if(article){
   const directArticle=mapArticle(article);A.unshift(directArticle);
   const [directStats,directLike,directSaved]=await Promise.all([
    sb.from("wm_news_stats").select("id,comment_count,like_count").eq("id",target).maybeSingle(),
    currentUser?sb.from("wm_news_likes").select("article_id").eq("user_id",currentUser.id).eq("article_id",target).maybeSingle():Promise.resolve({data:null,error:null}),
    currentUser?sb.from("wm_news_saved_posts").select("article_id").eq("user_id",currentUser.id).eq("article_id",target).maybeSingle():Promise.resolve({data:null,error:null})
   ]);
   const directError=directStats.error||directLike.error||directSaved.error;
   if(directError)toast(directError.message);
   else{
    newsStats[target]=directStats.data||{id:target,comment_count:0,like_count:0};
    directArticle.liked=Boolean(directLike.data);
    if(directSaved.data)savedArticleIds.add(target);
   }
  }
 }
 text();
 if(target&&A.some(a=>a.id===target))openReader(target);
}
function loadNews(){
 if(!newsLoadPromise)newsLoadPromise=loadNewsData().finally(()=>{newsLoadPromise=null});
 return newsLoadPromise;
}
async function loadMoreNews(){
 if(newsPageBusy||!hasMoreNews)return;
 newsPageBusy=true;const button=$("#news-load-more");button.disabled=true;
 try{
  const {data:rows,error}=await sb.from("wm_news_articles").select(NEWS_COLUMNS).eq("status","published")
   .order("published_at",{ascending:false,nullsFirst:false}).order("created_at",{ascending:false})
   .range(newsOffset,newsOffset+NEWS_PAGE_SIZE);
  if(error)throw error;
  const page=(rows||[]).slice(0,NEWS_PAGE_SIZE).map(mapArticle).filter(article=>!A.some(existing=>existing.id===article.id)),ids=page.map(article=>article.id);
  if(ids.length){
   const [stats,likes,saved]=await Promise.all([
    sb.from("wm_news_stats").select("id,comment_count,like_count").in("id",ids),
    currentUser?sb.from("wm_news_likes").select("article_id").eq("user_id",currentUser.id).in("article_id",ids):Promise.resolve({data:[],error:null}),
    currentUser?sb.from("wm_news_saved_posts").select("article_id").eq("user_id",currentUser.id).in("article_id",ids):Promise.resolve({data:[],error:null})
   ]);
   const requestError=stats.error||likes.error||saved.error;if(requestError)throw requestError;
   (stats.data||[]).forEach(item=>newsStats[item.id]=item);
   const likedIds=new Set((likes.data||[]).map(item=>item.article_id));
   page.forEach(article=>article.liked=likedIds.has(article.id));
   (saved.data||[]).forEach(item=>savedArticleIds.add(item.article_id));
  }
  A.push(...page);newsOffset+=Math.min((rows||[]).length,NEWS_PAGE_SIZE);hasMoreNews=(rows||[]).length>NEWS_PAGE_SIZE;
  renderNewsCards({append:true,articleIds:new Set(page.map(article=>article.id))});
 }catch(error){toast(error.message||UX().error)}
 finally{newsPageBusy=false;button.disabled=false}
}
async function toggleLike(id){
 if(!currentUser){requireAuth("like",id);return}
 if(!hasCurrentLegalConsent()){rememberInteraction({kind:"like",articleId:id});openConsentRequired();return}
 const {data:existing,error:readError}=await sb.from("wm_news_likes").select("article_id").eq("article_id",id).eq("user_id",currentUser.id).maybeSingle();
 if(readError){toast(readError.message);return}
 const result=existing?await sb.from("wm_news_likes").delete().eq("article_id",id).eq("user_id",currentUser.id):await sb.from("wm_news_likes").insert({article_id:id,user_id:currentUser.id});
 if(result.error){toast(result.error.message);return}
 const article=A.find(a=>a.id===id);if(article)article.liked=!existing;
 const {data:stats,error}=await sb.from("wm_news_stats").select("id,comment_count,like_count").eq("id",id).maybeSingle();
 if(error){toast(error.message);return}
 newsStats[id]=stats||{id,comment_count:0,like_count:0};updateActionCounts(id);
}
async function toggleSavedPost(id){
 if(!currentUser){requireAuth("save",id);return}
 if(!hasCurrentLegalConsent()){rememberInteraction({kind:"save",articleId:id});openConsentRequired();return}
 const isSaved=savedArticleIds.has(id);
 const result=isSaved
  ?await sb.from("wm_news_saved_posts").delete().eq("article_id",id).eq("user_id",currentUser.id)
  :await sb.from("wm_news_saved_posts").insert({article_id:id,user_id:currentUser.id});
 if(result.error){toast(result.error.message);return}
 if(isSaved)savedArticleIds.delete(id);else savedArticleIds.add(id);
 updateActionCounts(id);
 if(!authBox.hidden&&profileTab==="saved")loadProfileSection();
}
function updateActionCounts(id){
 const article=A.find(a=>a.id===id),liked=Boolean(article?.liked),saved=savedArticleIds.has(id);
 document.querySelectorAll(`[data-like="${CSS.escape(id)}"]`).forEach(button=>{button.innerHTML=`${interactionIcon("like",liked)}<span>${newsStats[id]?.like_count||0}</span>`;button.setAttribute("aria-pressed",String(liked))});
 document.querySelectorAll(`[data-comments="${CSS.escape(id)}"]`).forEach(button=>{button.innerHTML=`${interactionIcon("comment")}<span>${newsStats[id]?.comment_count||0}</span>`});
 document.querySelectorAll(`[data-save-post="${CSS.escape(id)}"]`).forEach(button=>{button.innerHTML=`${interactionIcon("save",saved)}<span>${saved?UX().savedPost:UX().savePost}</span>`;button.setAttribute("aria-label",saved?UX().unsavePost:UX().savePost);button.setAttribute("aria-pressed",String(saved))});
 document.querySelectorAll(`[data-post-comments="${CSS.escape(id)}"]`).forEach(section=>{const title=section.querySelector("h2");if(title)title.textContent=`${L().cm} · ${newsStats[id]?.comment_count||0}`});
}
function visitorId(){
 try{
  let id=localStorage.getItem("wm-visitor-id");
  if(!id){id=crypto.randomUUID();localStorage.setItem("wm-visitor-id",id)}
  return id;
 }catch{fallbackVisitorId||=crypto.randomUUID();return fallbackVisitorId}
}
async function recordArticleView(article){
 const viewerId=currentUser?.id||visitorId(),key=`wm-view:${viewerId}:${article.id}`;
 if(viewedArticleIds.has(key))return;
 try{
  if(localStorage.getItem(key)){viewedArticleIds.add(key);return}
 }catch{}
 viewedArticleIds.add(key);
 const {error}=await sb.rpc("wm_increment_view",{article:article.id,visitor_id:viewerId});
 if(error){
  viewedArticleIds.delete(key);
  toast(error.message);return;
 }
 try{localStorage.setItem(key,"1")}catch{}
 const {data,error:readError}=await sb.from("wm_news_articles").select("view_count").eq("id",article.id).maybeSingle();
 if(readError){toast(readError.message);return}
 if(data)article.views=Number(data.view_count)||0;
 document.querySelectorAll(`[data-views-for="${CSS.escape(article.id)}"]`).forEach(el=>el.textContent=`${article.views||0} ${L().views}`);
 const readerViews=$("#reader [data-reader-views]");if(readerViews)readerViews.textContent=String(article.views||0);
}
async function shareArticle(id){
 const article=A.find(a=>a.id===id);if(!article)return;
 const url=articleShareUrl(id);
 try{
  if(navigator.share){await navigator.share({title:article.title,text:article.title,url:url.href});return}
  if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url.href);toast(UX().copied);return}
  prompt(UX().copyLink,url.href);
 }catch(error){if(error.name!=="AbortError")toast(error.message||UX().error)}
}
function articleShareUrl(id){
 const publicUrl=$('meta[name="wm-public-url"]')?.content.trim();
 const url=publicUrl?new URL("/",publicUrl):new URL(location.href);
 url.searchParams.set("article",id);url.hash="";
 return url;
}
async function copyArticleLink(id){
 const url=articleShareUrl(id).href;
 try{
  if(navigator.clipboard?.writeText){await navigator.clipboard.writeText(url);toast(UX().copied);return}
  prompt(UX().copyLink,url);
 }catch(error){toast(error.message||UX().error)}
}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
function mv(i){const b=$("#bnav"),it=[...b.querySelectorAll("a,button")],t=it[i],p=b.querySelector(".pill");if(!t||!p||!t.offsetWidth)return;it.forEach(x=>x.classList.toggle("on",x===t));p.style.width=t.offsetWidth+"px";p.style.transform=`translateX(${t.offsetLeft}px)`}
function spy(){if($("#panel").classList.contains("open"))return;let k=0;["top","latest","world"].forEach((id,i)=>{const e=document.getElementById(id);if(e&&!e.hidden&&e.getBoundingClientRect().top<innerHeight*.45)k=i});mv(k)}
function scheduleSpy(){if(spyFrame)return;spyFrame=requestAnimationFrame(()=>{spyFrame=0;spy()})}
addEventListener("scroll",scheduleSpy,{passive:true});addEventListener("resize",scheduleSpy);$("#x").addEventListener("click",scheduleSpy);
/* reader */
function openReader(id,options={}){
 const a=A.find(x=>x.id===id);if(!a)return;
 const l=L(),images=a.extraImages.map(path=>`<div class="reader-media">${responsiveImage(path,{className:"reader-image",sizes:"(max-width:760px) 100vw, 760px",alt:a.title})}<div class="post-media-tools" data-post-media-tools><button type="button" data-image-view="${esc(path)}">${st.lang==="ar"?"تكبير الصورة":"View image"}</button><button type="button" data-image-download="${esc(path)}">${st.lang==="ar"?"تنزيل الصورة":"Download image"}</button></div></div>`).join(""),videos=a.videos.map(src=>`<video class="news-video" controls preload="none" src="${esc(src)}"></video>`).join("");
 const commentsCount=newsStats[a.id]?.comment_count||0,commentsVisible=Boolean(options.openComments||options.focusComment||options.focusReply);
 $("#reader").innerHTML=`<div class="rd"><button class="ib" id="rx" aria-label="${UX().close}" style="position:absolute;top:12px;inset-inline-end:12px;z-index:2">✕</button>${a.img?`${responsiveImage(a.image_path,{className:"reader-cover",loading:"eager",fetchpriority:"high",sizes:"(max-width:760px) 100vw, 760px",alt:a.title})}${imageTools(a)}`:""}<div class="rt"><span class="cat">${esc(categoryNames[a.cat]||l.cats[a.cat-1])}</span>${a.br?` <span class="tag-b">${l.brk}</span>`:""}<div class="post-byline">${postByline(a)}<time>${new Date(a.ts).toLocaleString(st.lang==="ar"?"ar":"en",{dateStyle:"medium",timeStyle:"short"})}</time></div><div class="rh">${esc(a.title)}</div><div class="meta">${a.source?`${sourceMarkup(a.source)} · `:""}<span data-reader-views>${a.views||0}</span> ${l.views}</div><div class="rb">${esc(a.body||"")}</div>${images}${videos}<div class="act post-actions"><button type="button" data-like="${esc(a.id)}" aria-label="${UX().likes}" aria-pressed="${Boolean(a.liked)}">${interactionIcon("like",Boolean(a.liked))}<span>${newsStats[a.id]?.like_count||0}</span></button><button type="button" data-comments="${esc(a.id)}" aria-label="${UX().comments}" aria-expanded="${commentsVisible}">${interactionIcon("comment")}<span>${commentsCount}</span></button><button type="button" data-share="${esc(a.id)}" aria-label="${UX().share}">${interactionIcon("share")}</button><button type="button" data-save-post="${esc(a.id)}" aria-label="${savedArticleIds.has(a.id)?UX().unsavePost:UX().savePost}" aria-pressed="${savedArticleIds.has(a.id)}">${interactionIcon("save",savedArticleIds.has(a.id))}<span>${savedArticleIds.has(a.id)?UX().savedPost:UX().savePost}</span></button></div><section class="post-comments" data-post-comments="${esc(a.id)}"${commentsVisible?"":" hidden"}><header class="post-comments-head"><h2>${l.cm} · ${commentsCount}</h2><button type="button" class="ib" data-close-comments aria-label="${UX().close}">✕</button></header><form class="cm-form post-comment-form" data-comment-form="${esc(a.id)}"><textarea name="content" maxlength="300" required placeholder="${UX().commentPlaceholder}"></textarea><button class="btn" type="submit">${UX().send}</button></form><div class="post-comment-list"></div></section></div></div>`;
 $("#reader").hidden=false;addCopyLinkButtons($("#reader"));
 const panel=$("#reader [data-post-comments]");
 if(commentsVisible)setPostCommentsOpen(panel,true);
 if(options.focusComment)setTimeout(()=>panel.querySelector("textarea")?.focus({preventScroll:true}),0);
 if(options.focusReply)loadPostComments(id,panel).then(()=>{const form=panel.querySelector(`[data-reply-form="${CSS.escape(options.focusReply)}"]`);if(form){form.hidden=false;form.querySelector("textarea")?.focus({preventScroll:true})}});
 recordArticleView(a);
}
document.addEventListener("submit",async e=>{
 const form=e.target.closest("[data-comment-form],[data-reply-form]");if(!form)return;e.preventDefault();if(form.dataset.submitting==="true"){toast(COMMENT_TEXT[st.lang].duplicate);return}
 const content=sanitizeComment(new FormData(form).get("content"));if(!content||content.length>300){toast(UX().error);return}
 const articleId=form.dataset.commentForm||form.dataset.articleId,parentId=form.dataset.replyForm||null;
 if(!currentUser){requireAuth("comment",articleId,content,parentId);return}
 if(await submitPostComment(articleId,content,parentId,form.closest("[data-post-comments]"),form))form.reset();
});
document.addEventListener("click",e=>{const c=e.target.closest(".card[data-id]");if(!c||e.target.closest(".post-actions,.post-comments,.post-media-tools"))return;openReader(c.dataset.id)});
function closeReader(){
 $("#reader").hidden=true;clearTimeout(commentRefreshTimer);commentRefreshTimer=null;
 stopWatchingPostComments();
}
$("#reader").onclick=e=>{if(e.target.id==="reader"||e.target.closest("#rx"))closeReader()};
addEventListener("keydown",e=>{if(e.key==="Escape"){if(!$("#wm-image-viewer").hidden)closeImageViewer();else closeReader()}});
/* admin lives in admin.html */
if(location.hash==="#admin")location.replace("admin.html");

/* dotted world map for the glass bar */
const LAND=[
[[-168,66],[-162,70],[-140,70],[-125,70],[-95,72],[-82,68],[-65,62],[-56,52],[-66,45],[-70,42],[-76,35],[-81,31],[-80,25],[-83,29],[-90,29],[-97,26],[-98,19],[-92,18],[-87,21],[-83,10],[-79,8],[-86,12],[-92,15],[-105,20],[-110,24],[-115,30],[-110,23],[-118,34],[-124,40],[-124,48],[-135,58],[-150,60],[-165,60]],
[[-55,60],[-45,60],[-20,70],[-20,82],[-60,82],[-70,76]],
[[-80,10],[-72,12],[-62,10],[-50,0],[-35,-6],[-40,-22],[-48,-28],[-58,-38],[-65,-42],[-68,-52],[-72,-52],[-75,-45],[-72,-30],[-70,-18],[-76,-14],[-81,-5]],
[[-10,36],[-9,43],[-2,44],[-4,48],[2,51],[8,54],[10,57],[5,60],[12,66],[20,70],[30,70],[40,66],[30,60],[28,55],[38,50],[40,45],[28,41],[24,38],[16,40],[12,44],[8,44],[3,43],[-6,36]],
[[-17,21],[-10,30],[-6,36],[10,37],[20,32],[32,31],[35,28],[43,12],[51,12],[40,-3],[40,-15],[35,-25],[27,-34],[18,-34],[12,-18],[9,-1],[9,4],[-8,4],[-17,14]],
[[28,41],[36,37],[43,37],[48,30],[57,25],[67,25],[72,20],[77,8],[80,14],[88,22],[92,22],[98,16],[100,2],[105,10],[110,20],[122,30],[122,40],[130,42],[140,46],[142,52],[155,52],[160,60],[180,66],[170,70],[140,72],[110,77],[80,73],[60,70],[40,66],[40,45]],
[[35,30],[43,30],[48,30],[56,24],[59,22],[52,16],[43,12],[35,28]],
[[130,31],[135,34],[141,36],[142,42],[145,44],[141,45],[139,38],[132,34]],
[[114,-22],[122,-18],[130,-12],[137,-12],[142,-11],[146,-19],[153,-26],[150,-37],[141,-38],[131,-31],[115,-34]],
[[95,5],[106,-6],[104,-6],[95,2]],[[109,2],[117,7],[119,0],[116,-4],[110,-3]],[[106,-6],[114,-8],[114,-7],[106,-5]],
[[-5,50],[1,51],[-2,58],[-6,57]],[[44,-25],[50,-15],[49,-12],[44,-17]],[[167,-46],[174,-41],[178,-38],[172,-35],[168,-44]]
];
const inPoly=(x,y,p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const a=p[i],b=p[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
function buildMap(){
 const BH=58,LAT0=72,LAT1=-48,k=4,h=BH*k,w=Math.round(h*360/(LAT0-LAT1)),c=document.createElement("canvas");c.width=w;c.height=h;
 const x=c.getContext("2d"),step=12;x.fillStyle=st.theme==="light"?"#3a1218":"#ffffff";
 for(let py=step/2;py<h;py+=step){const lat=LAT0-py/h*(LAT0-LAT1);
  for(let px=step/2;px<w;px+=step){const lon=px/w*360-180;
   if(LAND.some(p=>inPoly(lon,lat,p))){x.globalAlpha=.9;x.beginPath();x.arc(px,py,2.6,0,7);x.fill()}}}
 R.style.setProperty("--map",`url(${c.toDataURL("image/png")})`);R.style.setProperty("--mapw",(BH*w/h)+"px")}
paint();text();buildMap();syncGlobeAnimation();
sb.auth.getSession().then(async({data,error})=>{if(error){toast(error.message);return}await syncAccount(data.session);await loadNews();if(data.session&&!await ensureLegalConsent())return;await resumePendingInteraction()});
addEventListener("load",()=>setTimeout(()=>$("#loader").classList.add("off"),1200));
setTimeout(()=>$("#loader").classList.add("off"),2500);
const authCallbackParams=new URLSearchParams(location.hash.replace(/^#/,""));
const authCallbackError=authCallbackParams.get("error_code")||authCallbackParams.get("error");
if(authCallbackError){openAuth("signin");toast(authErrorText({code:authCallbackError,message:authCallbackParams.get("error_description")}))}
const legalQuery=new URLSearchParams(location.search).get("legal");
if(legalQuery==="terms"||legalQuery==="privacy"){openAuth("signin");openLegalView(legalQuery);$("#wm-legal-content").dataset.document=legalQuery}

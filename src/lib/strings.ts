/* كل النصوص عربي/إنجليزي — معتمدة من المالك (سمارت كرو: أنظمة ووكلاء ذكاء اصطناعي، مقرّ فولفسبورغ/ألمانيا، سوق الخليج) */

export type Lang = "ar" | "en";

export type Question =
  | { key: "name" | "company" | "focus"; type: "text"; title: string; ph: string; hint?: string }
  | { key: "industry" | "teamSize" | "customerManagement" | "aiUsage" | "readiness" | "budget" | "decisionRole"; type: "choice"; title: string; choices: string[]; hint?: string }
  | { key: "painTask"; type: "multiChoice"; title: string; choices: string[]; hint?: string }
  | { key: "whatsapp"; type: "tel"; title: string; ph: string; hint?: string }
  | { key: "email"; type: "email"; title: string; ph: string; hint?: string };

/* نصوص طبقة «Mission Control» — تنقّل، تلمتري، وشات هيرميس.
   النصوص المعتمدة أعلاه لم تتغيّر؛ هذه إضافات واجهة فقط. */
export interface MissionStrings {
  menu: string; close: string; menuAria: string; railAria: string;
  scroll: string; home: string; proof: string; contact: string;
  areaLabel: string; stepLabel: string; sectionLabel: string;
  kbItems: string[];
  hermesName: string; hermesRole: string; hermesCta: string;
  hermesNote: string; hermesAria: string; hermesStatus: string;
  /* نصوص لوحة المحادثة — جديدة، تنتظر صياغتك النهائية */
  chatGreeting: string; chatPlaceholder: string; chatSend: string;
  chatThinking: string; chatErrOffline: string; chatErrFailed: string;
  chatRetry: string; chatLog: string;
  whatsapp: string; deckAria: string;
}

export interface Strings {
  mc: MissionStrings;
  brandName: string; brandSub: string;
  navAria: string; navLinksAria: string;
  navWork: string; navProcess: string; navResults: string; navCta: string;
  langAria: string;
  /* الشريحة الثانية: سطران عريضان بدل «كيف نعمل؟» (قرار المالك 2026-08-10).
     howH باقٍ عنواناً داخلياً فقط، وhowNav هو اسمها في القائمة. */
  howH: string; howA: string; howB: string; howNav: string;
  heroKicker: string; h1a: string; h1b: string; sub: string;
  heroCap1: string; heroCap2: string; heroCap3: string;
  heroTag: string; heroAlt: string; problemAlt: string;
  opsKicker: string; opsHint: string; opsLive: string; opsAria: string; opsTabsAria: string;
  opsUnit: string; opsLoad: string;
  calcQ: string; calcAria: string; calcHUnit: string; calcOutPrefix: string; calcOutSuffix: string;
  cta: string; micro: string; trust: string;
  /* «قبل / بعد سمارت كرو» — شريحتان متقابلتان بالبنية نفسها:
     عنوان عريض · سطر تحته · سرد · سطر خافت. لا قوائم (قرار المالك 2026-08-10). */
  probKicker: string; probH: string; probSub: string; probP: string; probQ: string;
  prob1: string; prob2: string; prob3: string; prob4: string;
  stepsKicker: string; stepsNav: string; stepsH: string;
  step1t: string; step1p: string; step2t: string; step2p: string; step3t: string; step3p: string; step4t: string; step4p: string;
  benKicker: string; benH: string;
  ben1t: string; ben1p: string; ben2t: string; ben2p: string; ben3t: string; ben3p: string; ben4t: string; ben4p: string;
  /* شريحة النتائج صارت شريحة العلامات التجارية (قرار المالك 2026-08-10).
     نصوص ben* باقية بلا استعمال — لم تُحذف. الشعارات تصل لاحقاً من المالك. */
  brandsH: string; brandsP: string; brandsNav: string; brandsSoon: string;
  offerKicker: string; offerH: string; offerP: string;
  offer1: string; offer2: string; offer3: string;
  areaEyebrow: string;
  stream1: string; stream2: string; stream3: string;
  belt1: string[]; belt2: string[]; belt3: string[];
  s2k: string; s2h: string; s2sub: string; s2p: string; s2q: string;
  clientsLabel: string; proofH: string; proofP: string; proofNav: string; proofAria: string;
  /* عنوان الشركة كما يُكتب في ألمانيا — لاتيني دائماً، معزول عن اتجاه RTL */
  addrLabel: string; addr1: string; addr2: string;
  proof1: string; proof2: string; proof3: string; proof4: string;
  footTag: string; toggle: string;
  ok: string; enterHint: string;
  required: string; badEmail: string; badTel: string; badIntlTel: string;
  successKicker: string; successTitle: string; successBody: string;
  formAria: string;
  fallbackBig: string; fallbackSmall: string; waBtn: string; returnLink: string;
  sending: string; sendFailed: string; rateLimited: string;
  questions: Question[];
}

/* NBSP داخل عبارات micro: يمنع كسر السطر داخل العبارة الواحدة */
export const STRINGS: Record<Lang, Strings> = {
  ar: {
    mc: {
      menu: "القائمة",
      close: "إغلاق",
      menuAria: "قائمة الأقسام",
      railAria: "التنقّل بين الشرائح",
      scroll: "مرّر",
      home: "الرئيسية",
      proof: "الإثبات",
      contact: "التواصل",
      areaLabel: "مجال",
      stepLabel: "خطوة",
      sectionLabel: "قسم",
      kbItems: ["منتجاتك", "أسعارك", "نبرتك", "إجراءاتك", "أفضل ما نجح"],
      hermesName: "مساعد سمارت كرو",
      hermesRole: "مساعد الموقع",
      hermesCta: "تحدّث مع مساعدنا",
      hermesNote:
        "مساعد سمارت كرو يجيب عن أسئلتك ويساعدك في حجز مكالمة استكشافية مباشرة.",
      hermesAria: "لوحة محادثة مساعد سمارت كرو",
      hermesStatus: "غير متاح مؤقتاً",
      chatGreeting: "أهلاً وسهلاً في سمارت كرو. اسألني عن أي شيء يخصّ عملك، وإن ناسبك نحجز لك مكالمة استكشافية من هنا مباشرة.",
      chatPlaceholder: "اكتب رسالتك…",
      chatSend: "إرسال",
      chatThinking: "يكتب…",
      chatErrOffline: "مساعد سمارت كرو غير متاح الآن. احجز مكالمتك من النموذج أو راسلنا على واتساب ونردّ اليوم.",
      chatErrFailed: "تعذّر الوصول. جرّب مرة أخرى.",
      chatRetry: "إعادة المحاولة",
      chatLog: "سجلّ المحادثة",
      whatsapp: "واتساب",
      deckAria: "أقسام الصفحة",
    },
    brandName: "سمارت كرو",
    brandSub: "SMARTCREW",
    navAria: "التنقل الرئيسي",
    navLinksAria: "أقسام الصفحة",
    navWork: "الحل",
    navProcess: "كيف نعمل",
    navResults: "النتائج",
    navCta: "ابدأ الآن",
    langAria: "Switch to English",
    howH: "كيف نعمل؟",
    howA: "نضاعف إنتاج وفاعلية فريقك",
    howB: "بوكلاء مصمَّمين خصيصاً لشركتك",
    howNav: "الوكلاء",
    heroKicker: "سمارت كرو · أنظمة ووكلاء ذكاء اصطناعي لشركتك",
    h1a: "فريقك البشري يقود.",
    h1b: "والذكاء الاصطناعي ينفّذ.",
    sub: "كل مهمة في شركتك تبدأ من الصفر، لأن خبرتها مبعثرة بين الموظفين والملفات. نجمعها في مكان واحد، ونبني فوقها أنظمة ووكلاء ينفّذون المتكرّر — وأنت تعتمد.",
    heroCap1: "يبني بنك معرفتك",
    heroCap2: "يشغّل عملياتك",
    heroCap3: "ينفّذ بلا توقّف",
    heroTag: "تمّت المراجعة والاعتماد",
    heroAlt: "فريق عمل يراجع سير العمليات على أجهزة الحاسوب",
    problemAlt: "فريق يعمل حول طاولة مزدحمة بالأجهزة والمهام",
    opsKicker: "مجالاتنا",
    opsHint: "اختر مجالاً لترى ماذا نبني فيه",
    opsLive: "عرض تفاعلي",
    opsAria: "لوحة مجالات تفاعلية",
    opsTabsAria: "اختر مجال العمل",
    opsUnit: "مهمة في المجال",
    opsLoad: "جاهزية المجال",
    calcQ: "كم ساعة يومياً يقضي فريقك على المهام المتكررة؟",
    calcAria: "ساعات المهام المتكررة يومياً",
    calcHUnit: "ساعة/يوم",
    calcOutPrefix: "أي ",
    calcOutSuffix: " ساعة كل سنة في الروتين.",
    cta: "ابدأ الآن",
    micro: "30 دقيقة · مجانية بالكامل · بدون أي التزام",
    trust: "مقرّنا فولفسبورغ، ألمانيا · مكرّسون لأعمال الخليج والشرق الأوسط",
    probKicker: "المشكلة",
    probH: "قبل سمارت كرو…",
    probSub: "إنتاج متذبذب، وملفات مبعثرة",
    probP: "كل مهمة روتينية تستنزف مواردك. المعرفة موجودة، لكنها مبعثرة بين الموظفين والملفات — فتُجمَع من جديد كل مرة، وتخرج مع من يترك الشركة.",
    probQ: "وين السعر المعتمد؟ ماذا قلنا آخر مرة؟ أين ذلك الملف؟",
    prob1: "أين السعر المعتمد؟", prob2: "ماذا قلنا آخر مرة؟", prob3: "ما نبرة علامتنا؟", prob4: "أين ذلك الملف؟",
    stepsKicker: "كيف نعمل",
    /* اسم الشريحة في القائمة والتذييل. كان «كيف نعمل» فصار في القائمة سطران
       متطابقان تقريباً بعد أن صارت الشريحة الثانية «كيف نعمل؟» (2026-08-09). */
    stepsNav: "رحلتك معنا",
    stepsH: "رحلتك معنا، بأربع محطات…",
    step1t: "مسح مسار العمل", step1p: "خطوة بخطوة، كما يجري العمل فعلاً.",
    step2t: "نبني بنك معرفتك", step2p: "كل خبرة شركتك في مكان واحد.",
    step3t: "نبني الأنظمة والوكلاء", step3p: "وكلاء هيرميس، مهارات Claude.",
    step4t: "أنت تراجع وتعتمد", step4p: "الوكلاء ينفّذون، وأنت تعتمد.",
    benKicker: "لماذا سمارت كرو",
    benH: "نتائج تشوفها، لا وعود.",
    ben1t: "الوقت يعود لفريقك", ben1p: "المهمة تُنجز من بنك معرفتك في دقائق.",
    ben2t: "تنفيذ لا يتوقف", ben2p: "أنظمة ووكلاء على مدار الساعة.",
    ben3t: "معرفتك تبقى لك", ben3p: "تبقى في الشركة، لا تخرج مع أحد.",
    ben4t: "أنت المسيطر", ben4p: "لا شيء يُنشر قبل اعتمادك.",
    brandsH: "علامات تجارية نعتز بالعمل معها",
    brandsP: "شريحة عملاء تمتد من ألمانيا وصولاً إلى الخليج العربي، خصوصاً في الكويت والسعودية.",
    brandsNav: "عملاؤنا",
    brandsSoon: "الشعارات قيد الإضافة",
    offerKicker: "ابدأ اليوم",
    offerH: "اسأل نفسك: ما لو تمت أتمتة نصف أعمال شركتك؟",
    offerP: "هذا ليس مجرد افتراض. استكشف الممكن لترقية عمليات شركتك الآن، بمكالمة مجانية مع فريق الهندسة.",
    offer1: "مجانية بالكامل", offer2: "بدون أي التزام", offer3: "بخطة عملية تخرج فيها",
    areaEyebrow: "وكلاء سمارت كرو",
    stream1: "أنظمة التشغيل", stream2: "التسويق وتأهيل العملاء", stream3: "وكلاء التنظيم والعمليات",
    /* «عمليات مخصصة» آخر بند في كل قائمة عمداً: إشارة إلى أن المعروض أمثلة لا حصر */
    belt1: ["جرد ومخزون", "متابعة الإنتاج الحيّ", "لوحات تشغيل", "سير عمل داخلي", "تقارير آلية", "متابعة مهام", "عمليات مخصصة"],
    belt2: ["إنتاج محتوى", "توليد فيديوهات إعلانية", "توليد صور إعلانية", "تأهيل العملاء", "ردود آلية", "عمليات مخصصة"],
    belt3: ["بنك المعرفة", "مهارات Claude", "عروض عمل", "صياغة مستندات", "دعم الأدوار", "أرشفة منظّمة", "عمليات مخصصة"],
    s2k: "الحل",
    s2h: "بعد سمارت كرو",
    s2sub: "نؤسس بنك معرفتك، ونبني فوق ذلك كل شيء",
    s2p: "نجمع خبرتك المبعثرة في مكان واحد منظّم — وبعده لا شيء يبدأ من الصفر.",
    s2q: "منتجاتكم، أسعاركم، نبرتكم، وتحديث تلقائي لبنك المعرفة.",
    clientsLabel: "مقرّنا فولفسبورغ، ألمانيا · مكرّسون لأعمال الخليج والشرق الأوسط",
    proofH: "من فولفسبورغ إلى الخليج العربي",
    proofP: "حماية بيانات بمعايير أوروبية",
    proofNav: "مقرّنا",
    addrLabel: "المقرّ",
    addr1: "Rostocker Straße 11",
    addr2: "38444, Wolfsburg",
    proofAria: "مؤشرات الثقة والخدمة",
    proof1: "سنوات في بناء الأنظمة الرقمية",
    proof2: "حماية بيانات بمعايير أوروبية",
    proof3: "إنتاجية خط الإنتاج بالمتابعة الحيّة",
    proof4: "تنفيذ لا يتوقف",
    footTag: "من فولفسبورغ إلى الخليج · أنظمة بمعايير أوروبية",
    toggle: "EN",
    ok: "حسنًا",
    enterHint: "اضغط Enter ↵",
    required: "هذا الحقل مطلوب",
    badEmail: "يرجى إدخال بريد إلكتروني صحيح",
    badTel: "يرجى إدخال رقم صحيح",
    badIntlTel: "أدخل رقم واتساب مع رمز الدولة، ويبدأ بـ + أو 00",
    successKicker: "الخطوة الأخيرة",
    successTitle: "تم الاستلام.",
    successBody: "استلمنا طلبك — فريقنا يتواصل معك اليوم لتحديد موعد مكالمتك الاستكشافية المجانية.",
    formAria: "نموذج حجز مكالمة استكشافية",
    fallbackBig: "فريقنا يتواصل معك اليوم عبر واتساب أو البريد لتحديد الموعد.",
    fallbackSmall: "لا خطوات إضافية — رسالتك وصلت.",
    waBtn: "أو راسلنا مباشرة على واتساب",
    returnLink: "العودة إلى الصفحة",
    sending: "جارٍ الإرسال…",
    sendFailed: "تعذّر الإرسال — تحقق من اتصالك وحاول مجدداً، أو راسلنا على واتساب.",
    rateLimited: "محاولات كثيرة خلال دقيقة — انتظر قليلاً ثم أعد المحاولة.",
    questions: [
      { key: "name", type: "text", title: "ما اسمك الكامل؟", ph: "اكتب اسمك هنا" },
      { key: "whatsapp", type: "tel", title: "رقم الواتساب مع رمز الدولة؟", ph: "+965 5000 0000", hint: "رح يتم التواصل مباشرة على رقم الواتساب" },
      { key: "email", type: "email", title: "ما بريدك الإلكتروني؟", ph: "name@company.com", hint: "نرسل عليه تأكيد الموعد" },
      { key: "company", type: "text", title: "ما اسم الشركة أو النشاط التجاري؟", ph: "اسم الشركة" },
      { key: "industry", type: "choice", title: "في أي مجال تعمل؟", choices: [
        "تجارة إلكترونية", "عيادات وخدمات طبية", "مطاعم وضيافة", "عقارات", "تعليم وتدريب",
        "خدمات مهنية", "وكالات تسويق", "مقاولات", "تقنية", "مجال آخر",
      ] },
      { key: "teamSize", type: "choice", title: "كم عدد الموظفين؟",
        choices: ["أعمل بمفردي", "2–5", "6–15", "16–50", "أكثر من 50"] },
      { key: "painTask", type: "multiChoice", title: "ما المهام المتكررة التي تستهلك وقت فريقك أكثر؟", hint: "يمكنك اختيار أكثر من إجابة", choices: [
        "الرد على استفسارات العملاء", "متابعة العملاء المحتملين", "إدخال البيانات", "إعداد العروض والفواتير",
        "الرد على واتساب/إنستغرام", "نشر المحتوى", "جدولة المواعيد", "مهام أخرى",
      ] },
      { key: "focus", type: "text", title: "لو أتمتت شيئاً واحداً غداً، فما هو؟", ph: "سطر واحد يكفي", hint: "لا داعي للتفصيل" },
      { key: "customerManagement", type: "choice", title: "كيف تدير علاقاتك مع العملاء حالياً؟",
        choices: ["واتساب والرسائل", "جداول Excel/Google Sheets", "نظام CRM", "لا يوجد نظام منظّم", "نظام آخر"] },
      { key: "aiUsage", type: "choice", title: "هل تستخدم أدوات ذكاء اصطناعي حالياً؟",
        choices: ["نعم بشكل منظّم", "نعم بشكل بسيط", "لا، لكن مهتم جداً", "لا، ولا أعرف من أين أبدأ"] },
      { key: "readiness", type: "choice", title: "ما مدى جاهزيتك للبدء؟",
        choices: ["جاهز الآن", "خلال 1–3 أشهر", "في مرحلة استكشاف"] },
      { key: "budget", type: "choice", title: "ما نطاق الاستثمار التقريبي المناسب لتحسين عمليات شركتك؟", hint: "يساعدنا نجهّز توصيات واقعية قبل المكالمة", choices: [
        "أقل من 5,000 دولار", "5,000–15,000 دولار", "15,000–35,000 دولار", "أكثر من 35,000 دولار",
      ] },
      { key: "decisionRole", type: "choice", title: "هل أنت صاحب القرار؟",
        choices: ["نعم، صاحب القرار", "أحد صنّاع القرار", "أقدّم التوصية والقرار لغيري"] },
    ],
  },
  en: {
    mc: {
      menu: "Menu",
      close: "Close",
      menuAria: "Section menu",
      railAria: "Slide navigation",
      scroll: "Scroll",
      home: "Home",
      proof: "Proof",
      contact: "Contact",
      areaLabel: "Area",
      stepLabel: "Step",
      sectionLabel: "Section",
      kbItems: ["Your products", "Your prices", "Your voice", "Your procedures", "What worked best"],
      hermesName: "SmartCrew Assistant",
      hermesRole: "Website assistant",
      hermesCta: "Chat with our assistant",
      hermesNote:
        "SmartCrew Assistant answers your questions and helps you book a discovery call directly.",
      hermesAria: "SmartCrew Assistant chat panel",
      hermesStatus: "Temporarily unavailable",
      chatGreeting: "Welcome to SmartCrew. Ask me anything about your operation — and if it fits, we can book your discovery call right here.",
      chatPlaceholder: "Write your message…",
      chatSend: "Send",
      chatThinking: "typing…",
      chatErrOffline: "SmartCrew Assistant is unavailable right now. Book from the form or message us on WhatsApp and we reply today.",
      chatErrFailed: "Couldn't reach it. Try again.",
      chatRetry: "Retry",
      chatLog: "Conversation log",
      whatsapp: "WhatsApp",
      deckAria: "Page sections",
    },
    brandName: "SmartCrew",
    brandSub: "سمارت كرو",
    navAria: "Primary navigation",
    navLinksAria: "Page sections",
    navWork: "The solution",
    navProcess: "How we work",
    navResults: "Results",
    navCta: "Start now",
    langAria: "التبديل إلى العربية",
    howH: "How we work",
    howA: "We double your team's output",
    howB: "with agents built for your company",
    howNav: "The agents",
    heroKicker: "SMARTCREW · AI SYSTEMS & AGENTS FOR YOUR COMPANY",
    h1a: "Your people lead.",
    h1b: "AI executes.",
    sub: "Every task in your company starts from scratch, because its know-how is scattered across people and files. We gather it into one place, and build systems and agents on top that execute the repetitive work — while you approve.",
    heroCap1: "Builds your knowledge bank",
    heroCap2: "Runs your operations",
    heroCap3: "Executes nonstop",
    heroTag: "Reviewed & approved",
    heroAlt: "A team reviewing operations across their workstations",
    problemAlt: "A team working around a desk crowded with devices and tasks",
    opsKicker: "OUR AREAS",
    opsHint: "Pick an area to see what we build",
    opsLive: "INTERACTIVE",
    opsAria: "Interactive areas board",
    opsTabsAria: "Choose an area",
    opsUnit: "tasks in area",
    opsLoad: "area readiness",
    calcQ: "How many hours a day does your team spend on repetitive tasks?",
    calcAria: "Daily hours spent on repetitive tasks",
    calcHUnit: "h/day",
    calcOutPrefix: "That's ",
    calcOutSuffix: " hours a year on routine.",
    cta: "Start now",
    micro: "30 minutes · Completely free · No commitment",
    trust: "Based in Wolfsburg, Germany · dedicated to Gulf & MENA businesses",
    probKicker: "THE PROBLEM",
    probH: "Before SmartCrew…",
    probSub: "Uneven output, scattered files",
    probP: "Every routine task drains your resources. The knowledge exists, but it's scattered across people and files — so it's gathered again every time, and it walks out with whoever leaves.",
    probQ: "Where's the approved price? What did we say last time? Where's that file?",
    prob1: "Where's the approved price?", prob2: "What did we say last time?", prob3: "What's our brand voice?", prob4: "Where's that file?",
    stepsKicker: "HOW WE WORK",
    stepsNav: "Your journey",
    stepsH: "Your journey with us, in four stops…",
    step1t: "Mapping the workflow", step1p: "Step by step, how the work truly flows.",
    step2t: "We build your knowledge bank", step2p: "All your know-how in one place.",
    step3t: "We build the systems & agents", step3p: "Hermes agents, Claude Skills.",
    step4t: "You review & approve", step4p: "The agents execute, you approve.",
    benKicker: "WHY SMARTCREW",
    benH: "Results you can see, not promises.",
    ben1t: "Your team's time, back", ben1p: "Tasks are done from your knowledge bank in minutes.",
    ben2t: "Execution that never stops", ben2p: "Systems and agents, around the clock.",
    ben3t: "Your knowledge stays yours", ben3p: "It stays in the company, it leaves with no one.",
    ben4t: "You stay in control", ben4p: "Nothing is published before you approve it.",
    brandsH: "Brands we're proud to work with",
    brandsP: "A client base reaching from Germany to the Arabian Gulf — Kuwait and Saudi Arabia in particular.",
    brandsNav: "Our clients",
    brandsSoon: "Logos being added",
    offerKicker: "START TODAY",
    offerH: "Ask yourself: what if half your company's work ran itself?",
    offerP: "This isn't hypothetical. Explore what's possible for your operation now, in a free call with the engineering team.",
    offer1: "Completely free", offer2: "No commitment", offer3: "A practical plan to keep",
    areaEyebrow: "SmartCrew agents",
    stream1: "Operations systems", stream2: "Marketing & lead qualification", stream3: "Organization & operations agents",
    belt1: ["Inventory & stock", "Live production tracking", "Ops dashboards", "Internal workflow", "Automated reports", "Task tracking", "Custom operations"],
    belt2: ["Content production", "Ad video generation", "Ad image generation", "Lead qualification", "Auto replies", "Custom operations"],
    belt3: ["Knowledge bank", "Claude Skills", "Proposals", "Document drafting", "Role support", "Structured archive", "Custom operations"],
    s2k: "THE SOLUTION",
    s2h: "After SmartCrew",
    s2sub: "We build your knowledge bank, and everything else on top of it",
    s2p: "We gather your scattered know-how into one organized place — after that, nothing starts from scratch.",
    s2q: "Your products, your prices, your voice — and a knowledge bank that updates itself.",
    clientsLabel: "Based in Wolfsburg, Germany · dedicated to Gulf & MENA businesses",
    proofH: "From Wolfsburg to the Arabian Gulf",
    proofP: "Data protection to European standards",
    proofNav: "Our base",
    addrLabel: "Head office",
    addr1: "Rostocker Straße 11",
    addr2: "38444, Wolfsburg",
    proofAria: "Service and trust indicators",
    proof1: "years building digital systems",
    proof2: "data protection to European standards",
    proof3: "line output with live monitoring",
    proof4: "execution that never stops",
    footTag: "From Wolfsburg to the Gulf · systems built to European standards",
    toggle: "عربي",
    ok: "OK",
    enterHint: "press Enter ↵",
    required: "This field is required",
    badEmail: "Please enter a valid email",
    badTel: "Please enter a valid number",
    badIntlTel: "Enter WhatsApp with country code, starting with + or 00",
    successKicker: "LAST STEP",
    successTitle: "Received.",
    successBody: "We've got your request — our team reaches you today to set your free discovery call.",
    formAria: "Discovery call booking form",
    fallbackBig: "Our team reaches you today on WhatsApp or email to set the time.",
    fallbackSmall: "No extra steps — your message is in.",
    waBtn: "Or message us directly on WhatsApp",
    returnLink: "Back to the page",
    sending: "Sending…",
    sendFailed: "Couldn't send — check your connection and retry, or message us on WhatsApp.",
    rateLimited: "Too many attempts in one minute — wait a moment and try again.",
    questions: [
      { key: "name", type: "text", title: "What's your full name?", ph: "Type your name" },
      { key: "whatsapp", type: "tel", title: "WhatsApp number with country code?", ph: "+965 5000 0000", hint: "We'll contact you directly on WhatsApp" },
      { key: "email", type: "email", title: "What's your email?", ph: "name@company.com", hint: "We send the meeting confirmation there" },
      { key: "company", type: "text", title: "What's your company or business called?", ph: "Company name" },
      { key: "industry", type: "choice", title: "Which industry are you in?", choices: [
        "E-commerce", "Medical clinics & services", "Restaurants & hospitality", "Real estate", "Education & training",
        "Professional services", "Marketing agencies", "Construction", "Technology", "Other industry",
      ] },
      { key: "teamSize", type: "choice", title: "How many employees do you have?",
        choices: ["I work alone", "2–5", "6–15", "16–50", "More than 50"] },
      { key: "painTask", type: "multiChoice", title: "Which recurring tasks consume most of your team's time?", hint: "You can choose more than one", choices: [
        "Answering customer inquiries", "Following up with leads", "Data entry", "Preparing proposals & invoices",
        "Replying on WhatsApp/Instagram", "Publishing content", "Scheduling appointments", "Other tasks",
      ] },
      { key: "focus", type: "text", title: "If you could automate one thing tomorrow, what would it be?", ph: "One line is enough", hint: "No need for detail" },
      { key: "customerManagement", type: "choice", title: "How do you manage customer relationships today?",
        choices: ["WhatsApp & messages", "Excel/Google Sheets", "CRM system", "No organized system", "Another system"] },
      { key: "aiUsage", type: "choice", title: "Do you currently use AI tools?",
        choices: ["Yes, systematically", "Yes, in a basic way", "No, but very interested", "No, and unsure where to start"] },
      { key: "readiness", type: "choice", title: "How ready are you to begin?",
        choices: ["Ready now", "Within 1–3 months", "Exploring for now"] },
      { key: "budget", type: "choice", title: "What approximate investment range fits improving your operations?", hint: "This helps us prepare realistic recommendations", choices: [
        "Under $5,000", "$5,000–$15,000", "$15,000–$35,000", "More than $35,000",
      ] },
      { key: "decisionRole", type: "choice", title: "Are you a decision-maker?",
        choices: ["Yes, I am the decision-maker", "I am one of the decision-makers", "I recommend; someone else decides"] },
    ],
  },
};

export const BOOKING_URL = process.env.NEXT_PUBLIC_BOOKING_URL ?? "";
export const WHATSAPP = process.env.NEXT_PUBLIC_WHATSAPP ?? "";
/* هيرميس داخل الموقع: عند ضبط الرابط تُحمَّل الواجهة داخل اللوحة،
   وقبل ذلك تعرض اللوحة حالتها الحقيقية + بدائل التواصل. لا ادّعاء بأنه شغّال. */
export const HERMES_URL = process.env.NEXT_PUBLIC_HERMES_URL ?? "";

/* حُذفت متغيّرات NEXT_PUBLIC_HERO_* الثلاثة: كانت من زمنٍ لم يكن فيه فيديو إلا
   على الهيرو، فصار له مسار خاص بينما تمشي بقية الشرائح على قاعدة واحدة. النتيجة
   أن تحويل الموقع إلى مضيف خارجي نقل تسعة مشاهد وترك الهيرو محلياً — وهذا بالضبط
   ما حدث. الهيرو الآن يمرّ من نفس الباب: MEDIA_BASE يحكم الجميع. */

/* ------------------------------------------------------ مكتبة مقاطع الشرائح
   مصدر واحد لكل مشهد على الموقع: نسخة أفقية للديسكتوب، ونسخة عمودية للهاتف
   حين تجهز (فالهاتف يأخذ كادراً آخر للمشهد نفسه، لا قصّاً من الأفقي).
   الشريحة التي لا مقطع لها تبقى على «العالَم الإجرائي» في globals.css. */
export interface Clip {
  video: string;
  videoWebm: string;
  poster: string;
  videoPortrait?: string;
  videoPortraitWebm?: string;
  posterPortrait?: string;
}

/* أين تعيش المقاطع. فارغة = ملفات محلية في public/media يقدّمها الموقع نفسه.
   اضبطها برابط كلاوديناري (بلا شرطة أخيرة) فتنتقل المقاطع كلها إليه دفعة واحدة
   بلا لمس أي سطر كود — مثال:
   NEXT_PUBLIC_MEDIA_BASE=https://res.cloudinary.com/<cloud>/video/upload/f_auto,q_auto

   البوسترات تبقى محلية عمداً: مجموعها أقل من ميغابايت، وهي وحدها ما يُحمَّل مع
   الصفحة (المقاطع تنتظر حتى تصلها) — فخدمتها من نفس النطاق أسرع من قفزة DNS
   إلى مضيف آخر. والمقاطع هي وزن النطاق الحقيقي، فهي التي تستحق الـCDN. */
const MEDIA_BASE = (process.env.NEXT_PUBLIC_MEDIA_BASE ?? "").replace(/\/+$/, "");

const clip = (name: string, portrait?: string): Clip => ({
  video: `${MEDIA_BASE}/media/${name}.mp4`,
  videoWebm: `${MEDIA_BASE}/media/${name}.webm`,
  poster: `/media/${name}.jpg`,
  ...(portrait && {
    videoPortrait: `${MEDIA_BASE}/media/${portrait}.mp4`,
    videoPortraitWebm: `${MEDIA_BASE}/media/${portrait}.webm`,
    posterPortrait: `/media/${portrait}.jpg`,
  }),
});

export const CLIPS: Record<string, Clip> = {
  home: clip("hero-robot", "hero-robot-v"),
  /* «كيف نعمل؟» — إنسان خليجي وثلاثة وكلاء، أشرطة الحالة تجري على صدورهم.
     لا كادر عمودي بعد: على الهاتف يعمل بالشريط 16:9 حتى يُولَّد. */
  how: clip("crew-how"),
  /* الأرشيف — حالات غرفة واحدة: فوضى ← جمع ← ختم. الكادر العمودي لقطة
     مستقلة: الكاميرا تنظر بطول الممر بدل عرضه، لا قصّاً من الأفقي. */
  problem: clip("arc-chaos", "arc-chaos-v"),
  knowledge: clip("arc-gather", "arc-gather-v"),
  proof: clip("arc-vault", "arc-vault-v"),
  /* عالَم المكتب — نفس طابق الهيرو، وكل لقطة بزاوية ومقياس مختلفين حتى لا
     تتكرّر «روبوت واقف جنب مكتبه». الثلث الأدنى فارغ معتم: هناك يجلس النصّ. */
  "area-01": clip("ops-front", "ops-front-v"),   /* ثلاثة أرباع أمامي، الروبوت هو الأكبر */
  "area-02": clip("chat-wa", "chat-wa-v"),       /* قريبة على الشاشات، الروبوت خارج التركيز */
  "area-03": clip("floor-wake", "floor-wake-v"),
  process: clip("trio", "trio-v"),               /* ثلاثة وكلاء — بالعرض أفقياً، وفي العمق طولياً */
  outcomes: clip("watch-wall", "watch-wall-v"),  /* جدار الشاشات من الخلف */
  contact: clip("hall", "hall-v"),               /* الساحة والداشبورد */
};

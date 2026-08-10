import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "سمارت كرو SmartCrew — فريقك يقود، والذكاء الاصطناعي ينفّذ بلا توقّف.",
  description:
    "سمارت كرو — أنظمة ووكلاء ذكاء اصطناعي بمعايير ألمانية وحماية بيانات أوروبية، لأعمال الخليج. نبني بنك معرفة شركتك ونؤتمت المتكرّر. احجز مكالمة استكشافية مجانية.",
  openGraph: {
    title: "سمارت كرو SmartCrew",
    description: "فريقك يقود، والذكاء الاصطناعي ينفّذ بلا توقّف.",
  },
  icons: {
    /* أحادي اللون — لا لون تمييز في الهوية */
    icon:
      'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 26"><rect width="32" height="26" rx="5" fill="%23000000"/><g fill="none" stroke="%23F0F0FA" stroke-linecap="round" stroke-linejoin="round"><path d="M5,8 L11,13 L5,18" stroke-width="3.4" opacity="0.45"/><path d="M12,6 L19,13 L12,20" stroke-width="4.2" opacity="0.72"/><path d="M19,4 L27,13 L19,22" stroke-width="5"/></g></svg>',
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#000000",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        {/* يُشغّل حالة «إخفاء ثم ظهور» قبل أول رسم — بلا وميض، وبلا نص مخفي إن تعطّل الجافاسكربت */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('deck-live')" }} />
        {/* مايكروسوفت كلاريتي — من يدخل، وماذا يفعل، وكم يبقى (خرائط حرارة
            وتسجيل جلسات). السكربت غير متزامن فلا يؤخّر أول رسم، ومعرّف المشروع
            ليس سرّاً (يظهر لأي زائر في مصدر الصفحة) فمكانه الكود لا .env. */}
        <script
          dangerouslySetInnerHTML={{
            __html:
              '(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};' +
              't=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;' +
              'y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);' +
              '})(window, document, "clarity", "script", "y0cjt2dlkz");',
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}

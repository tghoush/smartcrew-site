# سمارت كرو — نسخة Next.js + TypeScript (فورك)

إعادة بناء كاملة لصفحة الهبوط `version-C-direct.html` **بنفس التصميم المعتمد حرفياً** — لكن فرونت + باكند بمشروع واحد.

> ⚠️ هذا فورك مستقل. الملف الأصلي `../version-C-direct.html` لم يُمَس ويبقى يعمل كما هو.

## ما الأفضل هنا عن النسخة الثابتة؟

| | النسخة الثابتة (HTML) | هذا الفورك (Next.js) |
|---|---|---|
| الفورم | إرسال أعمى `no-cors` — لا تعرف نجح أم فشل | ردّ حقيقي: نجاح / فشل مع رسالة وإعادة محاولة |
| الأسرار | `config.js` مكشوف بالمتصفح | كلها server-side في `.env.local` |
| الباكند | Edge Function منفصلة + سيرفر Python للتجربة | API route واحدة بالمشروع نفسه (`/api/lead`) |
| ضياع الليدز | ممكن (fire-and-forget) | مستحيل: Supabase → وإلا ملف محلي `.leads-dev.jsonl` |
| الحماية | فخ سبام فقط | فخ سبام + تحقق خادم + حدّ معدل 5/دقيقة |
| الكود | ملف واحد 2800 سطر | مكوّنات TypeScript مفصولة ومفحوصة الأنواع |

## التشغيل

```bash
cd smartcrew-next
npm install        # أول مرة فقط
npm run dev        # http://localhost:3000
```

الأسرار: انسخ `.env.example` إلى `.env.local` واملأه (تم نسخ قيم `backend/.env` الحالية تلقائياً).

## البنية

```
src/app/layout.tsx        الجذر + الخطوط + الميتا
src/app/page.tsx          الصفحة (تجمع المكوّنات)
src/app/globals.css       الـ CSS المعتمد منقول حرفياً من version-C-direct.html
src/app/api/lead/route.ts الباكند: تحقق + Supabase + تيليغرام + fallback ملف
src/components/           Nav / Hero+OpsDock / Sections / LeadForm / Landing
src/lib/strings.ts        كل النصوص عربي/إنجليزي (مطابقة للأصل حرفياً)
public/fonts, public/media  الأصول محلية — لا CDN
```

## قواعد ثابتة (من HANDOVER)

- لا `letter-spacing` على العربية أبداً — إنجليزي فقط.
- شعار الشيفرون لا يُقلب في RTL.
- كل نص موجود بالعربية والإنجليزية معاً في `strings.ts`.
- CTA واحد: حجز المكالمة الاستكشافية.

## النشر

`npm run build` ثم أي استضافة Node/‏Vercel. الأسرار تُضاف كـ Environment Variables في لوحة الاستضافة — لا تُرفع `.env.local` أبداً.

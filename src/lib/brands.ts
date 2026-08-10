/* صفّ علامات العملاء على شريحة «عملاؤنا».
   الملفات ناتج `node scripts/brand-logos.mjs` — أحادية بيضاء على شفاف،
   والمصادر الأصلية محفوظة في public/brands/raw ولا تُحذف.

   `scale` معامل التسوية البصرية الذي حسبه السكربت من نسبة تغطية الحبر
   (لا من الارتفاع ولا العرض) — يُعدَّل بالعين عند اللزوم، فالسكربت يقترح
   والعين تحكم.

   الترتيب متعمَّد: عريض ثم طولي بالتناوب، حتى لا تتكتّل الشعارات العريضة
   في طرف والطولية في آخر فيبدو الصفّ مائلاً. */
export interface Brand {
  file: string;
  ar: string;
  en: string;
  scale: number;
}

export const BRANDS: Brand[] = [
  { file: "aruva",        ar: "أروفا",        en: "Aruva",        scale: 0.75 },
  { file: "restart",      ar: "ريستارت",      en: "Restart",      scale: 1.164 },
  { file: "elixir",       ar: "إكسير الحياة", en: "Elixir",       scale: 0.904 },
  { file: "regal-beauty", ar: "ريقال بيوتي",  en: "Regal Beauty", scale: 1.25 },
  { file: "mumkin",       ar: "مُمكِن",        en: "Mumkin",       scale: 0.849 },
  { file: "regal-honey",  ar: "عسل ريقال",    en: "Regal Honey",  scale: 1.015 },
];

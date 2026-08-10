import type { Strings } from "./strings";

/* مصدر واحد لترتيب الأقسام — يقرأ منه الـ nav والقائمة والتذييل.
   إضافة قسم هنا تظهر تلقائياً في كل مكان. */
export interface SectionDef {
  id: string;
  label: (t: Strings) => string;
}

/* الترتيب السردي (قرار صاحب المشروع 2026-08-08): الرئيسية ثم المشكلة ثم الحل،
   وبعدهما فقط نعدّد ما نعمله. المجالات الثلاثة كانت تتقدّم المشكلة، فكان الزائر
   يقرأ قائمة خدمات قبل أن يعرف لماذا يحتاجها. */
export const SECTIONS: SectionDef[] = [
  { id: "home",      label: (t) => t.mc.home },
  { id: "how",       label: (t) => t.howNav },
  /* أسماء القائمة = عناوين الشرائح نفسها بعد إعادة الصياغة (2026-08-10):
     «قبل سمارت كرو» و«بعد سمارت كرو» شريحتان متقابلتان، فالقائمة تعكس ذلك. */
  { id: "problem",   label: (t) => t.probH },
  { id: "knowledge", label: (t) => t.s2h },
  { id: "area-01",   label: (t) => t.stream1 },
  { id: "area-02",   label: (t) => t.stream2 },
  { id: "area-03",   label: (t) => t.stream3 },
  { id: "process",   label: (t) => t.stepsNav },
  { id: "outcomes",  label: (t) => t.brandsNav },
  { id: "proof",     label: (t) => t.proofNav },
  { id: "contact",   label: (t) => t.mc.contact },
];

export const SECTION_IDS = SECTIONS.map((s) => s.id);

/* أرقام لاتينية بصفرين — قاعدة ثابتة في اللغتين */
export const pad = (n: number): string => String(n).padStart(2, "0");

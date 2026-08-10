import type { ReactNode } from "react";

export interface SlideProps {
  id: string;
  /** مساحة الميديا ملء الشاشة */
  media: ReactNode;
  children: ReactNode;
  /** توسيط رأسي بدل الرسو في الأسفل */
  center?: boolean;
  label?: string;
  /** شريط يعبر الشريحة بعرضها كاملاً، خارج عمود المحتوى المحدود بـ1180px.
      يجلس أسفل المحتوى، ويلغي حشوة الجسم بنفسه ليلامس الحافتين. */
  bleed?: ReactNode;
}

/* الشريحة: ميديا ملء الخلفية، وكتلة محتوى واحدة راسية في الأسفل. لا شيء غير ذلك.
   لا علامات زوايا، ولا رقم شريحة، ولا إحداثيات، ولا كيكر فوق العنوان —
   الإحساس يأتي من الصورة والهدوء والمساحة، لا من كثرة العناصر. */
export function Slide({ id, media, children, center, label, bleed }: SlideProps) {
  return (
    <section
      id={id}
      data-slide
      className={`slide${center ? " slide--center" : ""}`}
      aria-label={label}
    >
      {media}
      <div className={`slide__body${bleed ? " slide__body--bleed" : ""}`}>
        <div className="slide__content">{children}</div>
        {bleed}
      </div>
    </section>
  );
}

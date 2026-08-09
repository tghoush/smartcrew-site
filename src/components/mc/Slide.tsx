import type { ReactNode } from "react";

export interface SlideProps {
  id: string;
  /** مساحة الميديا ملء الشاشة */
  media: ReactNode;
  children: ReactNode;
  /** توسيط رأسي بدل الرسو في الأسفل */
  center?: boolean;
  label?: string;
}

/* الشريحة: ميديا ملء الخلفية، وكتلة محتوى واحدة راسية في الأسفل. لا شيء غير ذلك.
   لا علامات زوايا، ولا رقم شريحة، ولا إحداثيات، ولا كيكر فوق العنوان —
   الإحساس يأتي من الصورة والهدوء والمساحة، لا من كثرة العناصر. */
export function Slide({ id, media, children, center, label }: SlideProps) {
  return (
    <section
      id={id}
      data-slide
      className={`slide${center ? " slide--center" : ""}`}
      aria-label={label}
    >
      {media}
      <div className="slide__body">
        <div className="slide__content">{children}</div>
      </div>
    </section>
  );
}

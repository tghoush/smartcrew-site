"use client";

import { useLang } from "@/lib/lang-context";
import { stagger } from "@/lib/motion";
import { CLIPS } from "@/lib/strings";
import { Slide } from "../mc/Slide";
import { Media, type SceneKey } from "../mc/Media";

/* المجالات الثلاثة — كل واحدة عالَم قائم بذاته. البنية موحّدة:
   «وكلاء سمارت كرو» فوق العنوان كسطر تعريفي، ثم اسم العائلة، ثم بنودها.
   البنود في صناديق صغيرة محدودة بخطّ شعرة — نفس حدّ الزر الوحيد في الموقع،
   فلا يدخل عنصر بصري جديد على اللغة (طلب المالك 2026-08-10: مرتّبة في
   بوكسات، بلا أي بهرجة). */
const WORLDS = [
  { id: "area-01", scene: "grid",   name: "stream1", belt: "belt1" },
  { id: "area-02", scene: "signal", name: "stream2", belt: "belt2" },
  { id: "area-03", scene: "matrix", name: "stream3", belt: "belt3" },
] as const;

export function Areas() {
  const { t } = useLang();

  return (
    <>
      {WORLDS.map((w) => (
        <Slide
          key={w.id}
          id={w.id}
          label={t[w.name]}
          media={<Media {...CLIPS[w.id]} scene={w.scene as SceneKey} />}
        >
          <div className="stack stack--wide">
            <div className="stack stack--tight">
              <p className="eyebrow rv" style={stagger(0)}>{t.areaEyebrow}</p>
              <h2 className="dsp h2 rv rv-wipe" style={stagger(1)}>{t[w.name]}</h2>
            </div>
            <ul className="chips">
              {t[w.belt].map((item, k) => (
                <li key={item} className="rv" style={stagger(k + 2)}>{item}</li>
              ))}
            </ul>
          </div>
        </Slide>
      ))}
    </>
  );
}

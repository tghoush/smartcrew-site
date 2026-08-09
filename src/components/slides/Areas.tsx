"use client";

import { useLang } from "@/lib/lang-context";
import { stagger } from "@/lib/motion";
import { CLIPS } from "@/lib/strings";
import { Slide } from "../mc/Slide";
import { Media, type SceneKey } from "../mc/Media";

/* المجالات الثلاثة — كل مجال عالَم قائم بذاته: صورة، عنوان، وما نبنيه فيه.
   بلا ترقيم: هذه بنود، لا تسلسل. */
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
            <h2 className="dsp h2 rv rv-wipe" style={stagger(0)}>{t[w.name]}</h2>
            <ul className="cols">
              {t[w.belt].map((item, k) => (
                <li key={item} className="rv" style={stagger(k + 1)}>{item}</li>
              ))}
            </ul>
          </div>
        </Slide>
      ))}
    </>
  );
}

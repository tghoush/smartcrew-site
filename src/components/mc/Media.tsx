"use client";

import { useEffect, useRef, type RefObject } from "react";

/* مساحة الميديا ملء الشاشة.
   الفيديو المستضاف (كلاوديناري) يُركَّب بتمرير `video` — بلا أي تغيير في التخطيط:
   نفس الإطار، نفس الـ scrim، نفس البارالاكس. وحتى يجهز، تحمل المساحة
   بوستر داكن مُدرَّج أو «عالَماً» إجرائياً. */

export type SceneKey =
  | "horizon" | "grid" | "signal" | "vault"
  | "shaft" | "matrix" | "north" | "approach";

export function Scene({ scene, className = "" }: { scene: SceneKey; className?: string }) {
  return (
    <div className={`scene scene--${scene}${className ? ` ${className}` : ""}`} aria-hidden="true">
      <i className="l1" />
      <i className="l2" />
      <i className="l3" />
    </div>
  );
}

/* عشر شرائح × فيديو = عشرة مقاطع تُفكّ شفرتها معاً وتخنق الجهاز.
   نشغّل المرئي فقط: نبدأ التحميل عند الاقتراب، ونوقف ما خرج من الشاشة. */
function useVisiblePlayback(enabled: boolean) {
  const ref = useRef<HTMLVideoElement>(null);
  /* آخر ما قاله المراقب عن هذا المقطع — نحتاجه عند العودة من تبويب خلفي */
  const onScreen = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!enabled || !el) return;

    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const start = () => {
      /* التحميل يبدأ عند الاقتراب فقط — لا نجرّ عشرة مقاطع عند فتح الصفحة */
      if (el.preload !== "auto") el.preload = "auto";
      void el.play().catch(() => {}); /* المتصفّح قد يرفض التشغيل التلقائي — لا يهمّ، البوستر باقٍ */
    };

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          onScreen.current = e.isIntersecting;
          if (e.isIntersecting) start();
          else if (!el.paused) el.pause();
        }
      },
      { rootMargin: "50% 0px", threshold: 0.01 },
    );
    io.observe(el);

    /* التبويب في الخلفية؟ لا داعي لفكّ الشفرة. وعند العودة نُقلع بأنفسنا:
       المراقب لا يُطلق أصلاً ما دام المستند مخفياً، فلو فُتحت الصفحة في تبويب
       خلفي ثم عاد إليها الزائر، بقي المقطع ساكناً إلى الأبد بانتظار حدث لن يأتي. */
    const onVisibility = () => {
      if (document.hidden) { if (!el.paused) el.pause(); return; }
      const r = el.getBoundingClientRect(); /* نفس هامش المراقب: نصف شاشة فوق وتحت */
      if (onScreen.current || (r.bottom > -innerHeight * 0.5 && r.top < innerHeight * 1.5)) start();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => { io.disconnect(); document.removeEventListener("visibilitychange", onVisibility); };
  }, [enabled]);

  return ref;
}

/* الشاشة الطولية تأخذ كادراً عمودياً مستقلاً — لا قصّاً من الكادر الأفقي.
   نفس الشرط في globals.css بالضبط؛ لو تغيّر هنا فليتغيّر هناك. */
export const PORTRAIT_MQ = "(max-aspect-ratio: 4/3)";

export interface MediaProps {
  /** رابط فيديو مستضاف (كلاوديناري) — عند وجوده يحلّ محلّ البوستر تلقائياً */
  video?: string;
  /** مصدر بديل بصيغة أحدث (WebM/AV1) — المتصفّح يختار الأخفّ */
  videoWebm?: string;
  /** نسخة عمودية للهاتف: كادر آخر للمشهد نفسه، لا قصّ من الأفقي */
  videoPortrait?: string;
  videoPortraitWebm?: string;
  /** بوستر النسخة العمودية */
  posterPortrait?: string;
  /** بوستر محلي؛ يعمل أيضاً كإطار أول للفيديو */
  poster?: string;
  /** وصف الصورة — يُترك فارغاً للخلفيات المحضة */
  alt?: string;
  /** عالَم إجرائي يملأ المساحة حين لا توجد صورة */
  scene?: SceneKey;
  /** تدرّج سينمائي للصور الفوتوغرافية */
  grade?: "none" | "mid" | "deep";
  /** حركة أمبيينت خفيفة على الصورة الثابتة (تُلغى تلقائياً مع الفيديو) */
  kenburns?: boolean;
  /** خط مسح بطيء يعبر الإطار */
  scan?: boolean;
}

/* المتصفّح يختار المصدر مرة واحدة عند التحميل: لو دار الجهاز بعدها بقي على
   الكادر الخطأ. ونبدّل البوستر هنا لا في الـ JSX حتى لا يختلف خادمٌ عن متصفّح. */
function usePortraitSource(
  ref: RefObject<HTMLVideoElement | null>,
  hasPortrait: boolean,
  posterPortrait?: string,
  poster?: string,
) {
  useEffect(() => {
    if (!hasPortrait) return;
    const mq = matchMedia(PORTRAIT_MQ);

    const setPoster = () => {
      const el = ref.current;
      if (!el) return;
      const wanted = (mq.matches ? posterPortrait ?? poster : poster) ?? "";
      if (wanted && el.poster !== wanted) el.poster = wanted;
    };

    const onChange = () => {
      const el = ref.current;
      setPoster();
      if (!el) return;
      /* إعادة التحميل هي ما يجعل المتصفّح يعيد اختيار <source> */
      const t = el.currentTime;
      const wasPlaying = !el.paused;
      el.load();
      el.currentTime = t;
      if (wasPlaying) void el.play().catch(() => {});
    };

    setPoster(); /* عند التركيب: المصدر مختار سلفاً، البوستر وحده يحتاج ضبطاً */
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [ref, hasPortrait, posterPortrait, poster]);
}

export function Media({
  video,
  videoWebm,
  videoPortrait,
  videoPortraitWebm,
  posterPortrait,
  poster,
  alt = "",
  scene,
  grade = "none",
  kenburns = true,
  scan = true,
}: MediaProps) {
  const videoRef = useVisiblePlayback(Boolean(video || videoWebm));
  const hasVideo = Boolean(video || videoWebm);
  const hasPortrait = Boolean(videoPortrait || videoPortraitWebm);
  usePortraitSource(videoRef, hasPortrait, posterPortrait, poster);
  const cls = [
    "media",
    hasPortrait ? "media--portrait" : "",
    grade === "mid" ? "media--grade" : grade === "deep" ? "media--grade-deep" : "",
    /* الفيديو يحمل حركته بنفسه — ken burns فوقه يصير حركتين متعارضتين */
    kenburns && poster && !hasVideo ? "media--kenburns" : "",
  ].filter(Boolean).join(" ");

  return (
    <div className={cls} aria-hidden={alt ? undefined : "true"}>
      <div className="media__inner">
        <div className="media__frame">
          {scene && <Scene scene={scene} />}
          {hasVideo ? (
            <video
              ref={videoRef}
              poster={poster}
              muted
              loop
              playsInline
              preload="none"
              disablePictureInPicture
            >
              {/* الترتيب هو القرار: المتصفّح يأخذ أول مصدر يطابق شرطه */}
              {videoPortraitWebm && <source media={PORTRAIT_MQ} src={videoPortraitWebm} type="video/webm" />}
              {videoPortrait && <source media={PORTRAIT_MQ} src={videoPortrait} type="video/mp4" />}
              {videoWebm && <source src={videoWebm} type="video/webm" />}
              {video && <source src={video} type="video/mp4" />}
            </video>
          ) : poster ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={poster} alt={alt} loading="lazy" decoding="async" />
          ) : null}
        </div>
      </div>
      <div className="media__scrim" />
      {scan && !hasVideo && <div className="media__scan" />}
    </div>
  );
}

/* روبوتات موظفي AI بشكل «هولوجرام»: رأس وكتفان من ضوء شفّاف، والكتفان يذوبان تحت (بلا قاعدة ولا ضوء تحتهم: طلبها 12-20).
   لكل موظف شكل رأس مختلف وخوذة (فايزر) بلونه. خطوط مسح أفقية، وشريط ضوء يمرّ،
   ورجفة خفيفة متل الصورة المعروضة بالضوء. الحركة من v2.css (sch-*)، وتشتغل فقط في البطاقة التي في الواجهة. */

/* لون الضوء نفسه (فيروزي فاتح) */
const H = "#8ff3ec";

/* لون خوذة كل موظف */
const VISOR = ["#f2ae8a", "#e7c27d", "#6fd0c8", "#9fd6a4", "#9cc0ee", "#efc56a", "#f0a08a", "#c7b2ea"];

/* شكل الرأس: واحد لكل موظف */
const HEAD = [
  "M56 56a24 24 0 1 0 48 0a24 24 0 1 0-48 0z",
  "M64 33h32a10 10 0 0 1 10 10v26a10 10 0 0 1-10 10H64a10 10 0 0 1-10-10V43a10 10 0 0 1 10-10z",
  "M80 29a22 22 0 0 1 22 22v10a22 22 0 0 1-44 0V51a22 22 0 0 1 22-22z",
  "M66 32h28l14 24-14 24H66L52 56z",
  "M54 78V58a26 26 0 0 1 52 0v20z",
  "M68 28h24a8 8 0 0 1 8 8v40a8 8 0 0 1-8 8H68a8 8 0 0 1-8-8V36a8 8 0 0 1 8-8z",
  "M50 56a30 23 0 1 0 60 0a30 23 0 1 0-60 0z",
  "M66 32h28l10 10v28l-10 10H66L56 70V42z",
];

/* الخوذة المضيئة: شكل مختلف لكل موظف */
const VIS = [
  (c: string) => `<rect x="60" y="49" width="40" height="10" rx="5" fill="${c}"/>`,
  (c: string) => `<circle cx="70" cy="54" r="4.5" fill="${c}"/><circle cx="90" cy="54" r="4.5" fill="${c}"/>`,
  (c: string) => `<rect x="66" y="52" width="28" height="4.5" rx="2.2" fill="${c}"/>`,
  (c: string) => `<path d="M63 48h34v6H83v13h-6V54H63z" fill="${c}"/>`,
  (c: string) => `<circle cx="80" cy="56" r="8" fill="none" stroke="${c}" stroke-width="3"/><circle cx="80" cy="56" r="2.6" fill="${c}"/>`,
  (c: string) => `<rect x="69" y="47" width="4" height="13" rx="2" fill="${c}"/><rect x="78" y="47" width="4" height="13" rx="2" fill="${c}"/><rect x="87" y="47" width="4" height="13" rx="2" fill="${c}"/>`,
  (c: string) => `<path d="M56 55q24-12 48 0q-24 8-48 0z" fill="${c}"/>`,
  (c: string) => `<rect x="64" y="50" width="9" height="9" rx="1.5" fill="${c}"/><rect x="87" y="50" width="9" height="9" rx="1.5" fill="${c}"/>`,
];

const NECK = "M72 79h16v22H72z";
const BUST = "M38 150q2-44 42-50q40 6 42 50z";

function holo(i: number): string {
  const k = `sch${i}`;
  const c = VISOR[i % VISOR.length];
  const head = HEAD[i % HEAD.length];
  const vis = VIS[i % VIS.length](c);
  return `<defs>
<linearGradient id="${k}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${H}" stop-opacity=".38"/><stop offset="1" stop-color="${H}" stop-opacity=".04"/></linearGradient>
<linearGradient id="${k}f" gradientUnits="userSpaceOnUse" x1="0" y1="112" x2="0" y2="150"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
<mask id="${k}m" maskUnits="userSpaceOnUse" x="0" y="0" width="160" height="160"><rect width="160" height="160" fill="url(#${k}f)"/></mask>
<pattern id="${k}p" width="4" height="3" patternUnits="userSpaceOnUse"><rect width="4" height="1" fill="#d4fffb" fill-opacity=".22"/></pattern>
<clipPath id="${k}c"><path d="${head}"/><path d="${NECK}"/><path d="${BUST}"/></clipPath>
</defs>
<g class="h-float"><g transform="translate(4 -6) scale(.95)" mask="url(#${k}m)"><g class="h-flick">
<path d="${BUST}" fill="url(#${k}b)" stroke="${H}" stroke-opacity=".5"/>
<path d="M80 104v46M52 122q28-8 56 0" fill="none" stroke="${H}" stroke-opacity=".3"/>
<path d="${NECK}" fill="url(#${k}b)" stroke="${H}" stroke-opacity=".45"/><path d="M72 86h16M72 93h16" stroke="${H}" stroke-opacity=".35"/>
<path d="${head}" fill="url(#${k}b)" stroke="${H}" stroke-opacity=".85" stroke-width="1.2"/>
<g clip-path="url(#${k}c)"><rect x="30" y="20" width="100" height="132" fill="url(#${k}p)"/><rect class="h-band" x="30" y="20" width="100" height="9" fill="#d4fffb" fill-opacity=".22"/></g>
<circle class="h-pulse" cx="99" cy="118" r="2.2" fill="${c}"/>
<g class="h-visor" style="filter:blur(4px)">${vis}</g><g class="h-visor">${vis}</g>
</g></g></g>`;
}

export const ROBOTS: string[] = VISOR.map((_, i) => holo(i));

export function Robot({ i }: { i: number }) {
  return (
    <svg className="sc-bot__svg" viewBox="0 0 160 150" aria-hidden="true" dangerouslySetInnerHTML={{ __html: ROBOTS[i % ROBOTS.length] }} />
  );
}

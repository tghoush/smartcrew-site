// يقرأ بطاقات الموظفين (CV) من النص المعتمد ويكتبها JSON للموقع — النص كما هو حرفياً.
// التشغيل: node scripts/employees-from-md.mjs <مسار الملف المعتمد> (الملف نفسه لا يُرفع للريبو: فيه ملاحظات داخلية)
import { readFileSync, writeFileSync } from "node:fs";
const src = process.argv[2];
if (!src) { console.error("usage: node scripts/employees-from-md.mjs <approved-text.md>"); process.exit(1); }
const md = readFileSync(src, "utf8").replace(/\r/g, "");
const part = md.split("# رابعاً: بطاقات الموظفين (CV)")[1].split("\n# خامساً")[0];
const blocks = part.split(/\n## /).slice(1);
const strip = (s) => s.replace(/\*\*/g, "").trim();
const out = blocks.map((b) => {
  const lines = b.split("\n");
  const name = lines[0].trim();
  const role = strip(lines.find((l) => /^\*\*/.test(l)));
  const dept = lines[lines.findIndex((l) => /^\*\*/.test(l)) + 1].trim();
  const facts = lines.filter((l) => /^\| \*\*/.test(l)).map((l) => {
    const [, k, v] = l.split("|").map((x) => x.trim());
    return { k: strip(k), v };
  });
  const sec = {};
  b.split(/\n### /).slice(1).forEach((s) => {
    const [head, ...rest] = s.split("\n");
    sec[head.trim()] = rest.filter((l) => l.trim() && !/^---/.test(l) && !/^\*\*راسلنا/.test(l));
  });
  const list = (arr) => (arr || []).map((l) => l.replace(/^(\d+\.|-)\s*/, "").trim());
  const skills = list(sec["المهارات"]).map((l) => {
    const m = l.match(/^\*\*(.+?):\*\*\s*(.*)$/);
    return m ? { k: m[1], v: m[2] } : { k: "", v: strip(l) };
  });
  const closing = strip(lines.find((l) => /^\*\*راسلنا/.test(l)) || "");
  return {
    name, role, dept, facts,
    about: list(sec["نبذة"]).join(" "),
    tasks: list(sec["المهام الموكلة إليه"]),
    skills,
    can: list(sec["الصلاحيات الممنوحة له"]),
    cannot: list(sec["ما لا يملك صلاحيته"]),
    onboarding: list(sec["مرحلة التأهيل — ما نقوم به قبل مباشرته"]),
    closing,
  };
});
writeFileSync(new URL("../src/lib/employees.json", import.meta.url), JSON.stringify(out, null, 2) + "\n");
console.log(out.map((e) => `${e.name}: ${e.facts.length} facts, ${e.tasks.length} tasks, ${e.skills.length} skills, ${e.can.length}/${e.cannot.length}, ${e.onboarding.length} onb`).join("\n"));

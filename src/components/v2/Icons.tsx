/* أيقونات خطّية للصفحة الجديدة — كلها currentColor */

type P = { size?: number };
const base = (size: number) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
});

/* شعار الشيفرون الممتلئ — لا ينقلب في RTL */
export function Chevrons({ size = 26 }: P) {
  return (
    <svg width={size} height={size * 0.84} viewBox="0 0 50 42" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <path d="M5 15 L14 21 L5 27" strokeWidth="5" />
        <path d="M17 10 L27 21 L17 32" strokeWidth="6" />
        <path d="M30 4 L43 21 L30 38" strokeWidth="7" />
      </g>
    </svg>
  );
}

export function Calendar({ size = 20 }: P) {
  return (
    <svg {...base(size)}>
      <rect x="4" y="5.5" width="16" height="14" rx="2.5" />
      <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
    </svg>
  );
}

export function Wave({ size = 22 }: P) {
  return (
    <svg {...base(size)} strokeWidth={2}>
      <path d="M3 12h.01M6 10v4M9 8v8M12 10.5v3M15 7v10M18 10v4M21 12h.01" />
    </svg>
  );
}

export function WhatsApp({ size = 20 }: P) {
  return (
    <svg {...base(size)} strokeWidth={1.7}>
      <path d="M20 12a8 8 0 0 1-11.9 7L4 20l1.1-4A8 8 0 1 1 20 12Z" />
      <path d="M9.2 9.4c0 3 2.4 5.4 5.4 5.4l.8-1.3-1.7-.9-.8.8a4.4 4.4 0 0 1-2-2l.8-.8-.9-1.7Z" />
    </svg>
  );
}

export function Check({ size = 12 }: P) {
  return (
    <svg {...base(size)} strokeWidth={2.6}>
      <path d="M5 12.5 9.5 17 19 7" />
    </svg>
  );
}

/* سهم «التالي» — في RTL يشير لليسار */
export function ArrowLeft({ size = 18 }: P) {
  return (
    <svg {...base(size)} strokeWidth={2.2}>
      <path d="M19 12H5M11 6l-6 6 6 6" />
    </svg>
  );
}

export function ArrowRight({ size = 18 }: P) {
  return (
    <svg {...base(size)} strokeWidth={2.2}>
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

export function Burger({ size = 20 }: P) {
  return (
    <svg {...base(size)}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}

export function Close({ size = 18 }: P) {
  return (
    <svg {...base(size)}>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

/* أيقونة كل قسم في بطاقات الموظفين */
export function DeptIcon({ dept, size = 26 }: { dept: string } & P) {
  const p = base(size);
  if (dept.includes("التسويق"))
    return (
      <svg {...p}>
        <path d="M4 10v4a1 1 0 0 0 1 1h2l5 4V5L7 9H5a1 1 0 0 0-1 1Z" />
        <path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11" />
      </svg>
    );
  if (dept.includes("خدمة العملاء"))
    return (
      <svg {...p}>
        <path d="M20 11.5a7.5 7.5 0 0 1-11 6.6L4 19.5l1.4-4.2A7.5 7.5 0 1 1 20 11.5Z" />
        <path d="M9 11.5h.01M12.5 11.5h.01M16 11.5h.01" strokeWidth={2.4} />
      </svg>
    );
  if (dept.includes("المبيعات"))
    return (
      <svg {...p}>
        <path d="M4 19V5M4 19h16" />
        <path d="M7.5 15l3.5-4 3 2.5 5-6.5M15.5 7H19v3.5" />
      </svg>
    );
  if (dept.includes("الإدارة"))
    return (
      <svg {...p}>
        <rect x="5" y="3.5" width="14" height="17" rx="2" />
        <path d="M8.5 8h7M8.5 12h7M8.5 16h4" />
      </svg>
    );
  if (dept.includes("المالي"))
    return (
      <svg {...p}>
        <path d="M6 3.5h12v17l-3-2-3 2-3-2-3 2Z" />
        <path d="M9 8.5h6M9 12h6M9 15.5h3" />
      </svg>
    );
  if (dept.includes("الموارد البشرية"))
    return (
      <svg {...p}>
        <circle cx="9" cy="8.5" r="3" />
        <path d="M3.5 19a5.5 5.5 0 0 1 11 0" />
        <circle cx="17" cy="9.5" r="2.4" />
        <path d="M16 14.2a4.6 4.6 0 0 1 4.6 4.8" />
      </svg>
    );
  return (
    <svg {...p}>
      <path d="M12 3.5 20 8v8l-8 4.5L4 16V8Z" />
      <path d="M4 8l8 4.5L20 8M12 12.5v8" />
    </svg>
  );
}

import Link from "next/link";
import Icon from "./Icon";

const cx = (...a) => a.filter(Boolean).join(" ");

const VARIANTS = {
  primary: "bg-blue-600 text-white hover:bg-blue-700 shadow-sm",
  secondary: "bg-white text-slate-700 border border-slate-200 hover:bg-slate-50",
  danger: "bg-red-600 text-white hover:bg-red-700 shadow-sm",
  ghost: "text-slate-600 hover:bg-slate-100",
};

export function Button({ variant = "primary", icon, children, className, type = "button", ...props }) {
  return (
    <button
      type={type}
      className={cx(
        "inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 disabled:cursor-not-allowed disabled:opacity-60",
        VARIANTS[variant],
        className
      )}
      {...props}
    >
      {icon && <Icon name={icon} className="h-4 w-4" />}
      {children}
    </button>
  );
}

export function IconButton({ icon, label, tone = "default", ...props }) {
  const tones = { default: "hover:bg-slate-100 hover:text-slate-900", danger: "hover:bg-red-50 hover:text-red-600" };
  return (
    <button type="button" title={label} aria-label={label} className={cx("rounded-md p-1.5 text-slate-500 transition-colors", tones[tone])} {...props}>
      <Icon name={icon} className="h-4 w-4" />
    </button>
  );
}

export function Card({ className, children }) {
  return <div className={cx("rounded-xl border border-slate-200/80 bg-white shadow-[0_1px_2px_rgba(15,23,42,0.04)]", className)}>{children}</div>;
}

export function PageHeader({ title, subtitle, children }) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-navy-900 sm:text-2xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      <div className="no-print flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

export function StatCard({ label, value, hint, icon, href }) {
  const body = (
    <Card className="p-5 transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span className="rounded-lg bg-navy-50 p-2 text-navy-700"><Icon name={icon} className="h-4 w-4" /></span>
      </div>
      <p className="mt-3 text-3xl font-semibold tracking-tight text-navy-900">{value}</p>
      {hint && <p className="mt-1 text-xs text-slate-400">{hint}</p>}
    </Card>
  );
  return href ? <Link href={href} className="block">{body}</Link> : body;
}

export function Badge({ tone = "slate", children }) {
  const tones = {
    slate: "bg-slate-100 text-slate-600",
    green: "bg-emerald-50 text-emerald-700",
    amber: "bg-amber-50 text-amber-700",
    blue: "bg-blue-50 text-blue-700",
    red: "bg-red-50 text-red-700",
  };
  return <span className={cx("inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium", tones[tone])}>{children}</span>;
}

export function SearchInput({ value, onChange, placeholder = "Cari..." }) {
  return (
    <div className="relative">
      <Icon name="search" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 sm:w-64"
      />
    </div>
  );
}

export function FilterSelect({ label, value, onChange, options }) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
    >
      <option value="">{label}: semua</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>{o.label}</option>
      ))}
    </select>
  );
}

export function Field({ label, error, help, required, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-slate-700">
        {label}
        {required && <span className="text-red-500"> *</span>}
      </span>
      {children}
      {help && !error && <span className="mt-1 block text-xs text-slate-400">{help}</span>}
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  );
}

export const inputCls = (error) =>
  cx(
    "w-full rounded-lg border bg-white px-3 py-2 text-sm outline-none transition disabled:bg-slate-50 disabled:text-slate-500",
    error ? "border-red-400 focus:ring-2 focus:ring-red-500/20" : "border-slate-200 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"
  );

export function Alert({ tone = "red", children }) {
  const t = { red: "border-red-200 bg-red-50 text-red-700", amber: "border-amber-200 bg-amber-50 text-amber-800", blue: "border-blue-200 bg-blue-50 text-blue-800" };
  return (
    <div className={cx("flex items-start gap-2 rounded-lg border px-3 py-2.5 text-sm", t[tone])}>
      <Icon name="alert" className="mt-0.5 h-4 w-4 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

export function DetailList({ items }) {
  return (
    <dl className="divide-y divide-slate-100">
      {items.map(([k, v]) => (
        <div key={k} className="flex flex-col gap-0.5 py-2.5 sm:flex-row sm:gap-4">
          <dt className="w-40 shrink-0 text-sm text-slate-500">{k}</dt>
          <dd className="break-words text-sm font-medium text-slate-900">{v === "" || v === null || v === undefined ? "-" : v}</dd>
        </div>
      ))}
    </dl>
  );
}

export function BarList({ items, emptyText = "Belum ada data." }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  if (!items.length) return <p className="text-sm text-slate-400">{emptyText}</p>;
  return (
    <ul className="space-y-3">
      {items.map((i) => (
        <li key={i.label}>
          <div className="mb-1 flex justify-between text-sm">
            <span className="text-slate-600">{i.label}</span>
            <span className="font-medium text-slate-900">{i.value}</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-blue-600 transition-all duration-500" style={{ width: `${(i.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function LineChart({ points }) {
  if (!points.length) return null;
  const W = 520, H = 200, pad = 32;
  const x = (i) => (points.length === 1 ? W / 2 : pad + (i * (W - pad * 2)) / (points.length - 1));
  const y = (v) => H - pad - (Math.min(Math.max(v, 0), 4) / 4) * (H - pad * 2);
  const d = points.map((p, i) => `${i ? "L" : "M"}${x(i)},${y(p.value)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Grafik perkembangan IPS">
      {[0, 1, 2, 3, 4].map((t) => (
        <g key={t}>
          <line x1={pad} x2={W - pad} y1={y(t)} y2={y(t)} stroke="#e2e8f0" strokeDasharray="3 3" />
          <text x={pad - 8} y={y(t) + 4} textAnchor="end" fontSize="10" fill="#94a3b8">{t}</text>
        </g>
      ))}
      <path d={d} fill="none" stroke="#2563eb" strokeWidth="2.5" strokeLinejoin="round" />
      {points.map((p, i) => (
        <g key={p.label}>
          <circle cx={x(i)} cy={y(p.value)} r="4" fill="#fff" stroke="#2563eb" strokeWidth="2" />
          <text x={x(i)} y={y(p.value) - 10} textAnchor="middle" fontSize="11" fontWeight="600" fill="#0f2150">{p.value.toFixed(2)}</text>
          <text x={x(i)} y={H - 10} textAnchor="middle" fontSize="10" fill="#64748b">{p.label}</text>
        </g>
      ))}
    </svg>
  );
}

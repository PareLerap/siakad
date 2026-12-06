"use client";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Icon from "@/components/ui/Icon";
import { ToastProvider } from "@/components/ui/Feedback";
import { authApi } from "@/lib/api";
import { useResource } from "@/lib/hooks";

export const ROLES = { admin: "Administrator", dosen: "Dosen", mahasiswa: "Mahasiswa" };
const ALL = ["admin", "dosen", "mahasiswa"];
export const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: "grid", roles: ALL },
  { href: "/mahasiswa", label: "Data Mahasiswa", icon: "users", roles: ["admin", "dosen"] },
  { href: "/dosen", label: "Data Dosen", icon: "user", roles: ["admin"] },
  { href: "/mata-kuliah", label: "Mata Kuliah", icon: "book", roles: ALL },
  { href: "/krs", label: "Manajemen KRS", icon: "clipboard", roles: ALL },
  { href: "/nilai", label: "Manajemen Nilai", icon: "award", roles: ["admin", "dosen"] },
  { href: "/khs", label: "KHS", icon: "file", roles: ALL },
  { href: "/ringkasan", label: "Ringkasan Akademik", icon: "chart", roles: ALL },
  { href: "/pengguna", label: "Akun Pengguna", icon: "lock", roles: ["admin"] },
  { href: "/profil", label: "Profil Pengguna", icon: "user", roles: ALL },
];

const RoleCtx = createContext({ user: null, role: "mahasiswa", nim: "", nidn: "", canWrite: false, canGrade: false, canKrs: false, logout: () => {} });
export const useRole = () => useContext(RoleCtx);

const loadMe = () => authApi.me();
const startsWith = (path, href) => path === href || path.startsWith(`${href}/`);

function FullScreen({ children }) {
  return <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 text-sm text-slate-500">{children}</div>;
}

export default function Shell({ children }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const isLogin = pathname === "/login";
  const { data: user, error, loading, reload } = useResource(loadMe);

  useEffect(() => {
    if (!isLogin && !loading && !error && !user) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [isLogin, loading, error, user, pathname, router]);

  const role = user?.role ?? "mahasiswa";
  const ctx = useMemo(
    () => ({
      user,
      role,
      nim: user?.nim ?? "",
      nidn: user?.nidn ?? "",
      canWrite: role === "admin",
      canGrade: role !== "mahasiswa",
      canKrs: role === "admin" || role === "mahasiswa",
      logout: async () => {
        try {
          await authApi.logout();
        } finally {
          window.location.assign("/login");
        }
      },
    }),
    [user, role]
  );

  if (isLogin) return <ToastProvider>{children}</ToastProvider>;
  if (loading && !user) return <FullScreen>Memuat sesi...</FullScreen>;
  if (error && !user) {
    return (
      <FullScreen>
        <div className="text-center">
          <p className="mb-3 text-red-600">{error}</p>
          <button type="button" onClick={reload} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-slate-700 hover:bg-slate-50">Coba lagi</button>
        </div>
      </FullScreen>
    );
  }
  if (!user) return <FullScreen>Mengalihkan ke halaman login...</FullScreen>;

  const items = NAV.filter((n) => n.roles.includes(role));
  const current = NAV.find((n) => startsWith(pathname, n.href));
  const allowed = pathname === "/" || !current || current.roles.includes(role);

  const nav = (
    <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4" aria-label="Menu utama">
      {items.map((n) => {
        const active = startsWith(pathname, n.href);
        return (
          <Link key={n.href} href={n.href} onClick={() => setOpen(false)} aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${active ? "bg-white/10 text-white" : "text-blue-100/70 hover:bg-white/5 hover:text-white"}`}>
            <Icon name={n.icon} className="h-4 w-4" />
            {n.label}
          </Link>
        );
      })}
    </nav>
  );

  const brand = (
    <div className="flex h-16 items-center gap-2.5 border-b border-white/10 px-5">
      <span className="rounded-lg bg-blue-500 p-1.5 text-white"><Icon name="cap" className="h-5 w-5" /></span>
      <div className="leading-tight">
        <p className="text-sm font-semibold text-white">SIAKAD</p>
        <p className="text-[11px] text-blue-100/60">Universitas Hasanuddin</p>
      </div>
    </div>
  );

  const logoutBtn = (
    <div className="border-t border-white/10 p-3">
      <button type="button" onClick={ctx.logout} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-blue-100/70 transition-colors hover:bg-white/5 hover:text-white">
        <Icon name="logout" className="h-4 w-4" /> Keluar
      </button>
    </div>
  );

  return (
    <RoleCtx.Provider value={ctx}>
      <ToastProvider>
        <a href="#konten" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[80] focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-sm">Lewati ke konten</a>
        <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-navy-950 lg:flex">{brand}{nav}{logoutBtn}</aside>

        {open && (
          <div className="no-print fixed inset-0 z-40 lg:hidden">
            <div className="absolute inset-0 bg-navy-950/60" onClick={() => setOpen(false)} />
            <aside className="page-enter absolute inset-y-0 left-0 flex w-64 flex-col bg-navy-950">{brand}{nav}{logoutBtn}</aside>
          </div>
        )}

        <div className="min-h-screen lg:pl-64 print:pl-0">
          <header className="no-print sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6">
            <button type="button" aria-label="Buka menu" onClick={() => setOpen(true)} className="rounded-md p-2 text-slate-600 hover:bg-slate-100 lg:hidden">
              <Icon name="menu" />
            </button>
            <h2 className="truncate text-sm font-medium text-slate-600">{current?.label ?? "SIAKAD"}</h2>
            <div className="ml-auto flex items-center gap-2">
              <Link href="/profil" className="flex items-center gap-2 rounded-full border border-slate-200 py-1 pl-1 pr-3 text-sm hover:bg-slate-50">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-navy-900 text-xs font-semibold text-white">{(user.nama || user.username)[0]?.toUpperCase()}</span>
                <span className="hidden max-w-[10rem] truncate text-slate-700 sm:inline">{user.nama || user.username} <span className="text-slate-400">({ROLES[role]})</span></span>
              </Link>
            </div>
          </header>
          <main id="konten" key={pathname} className="page-enter mx-auto max-w-7xl px-4 py-6 sm:px-6 print:p-0">
            {allowed ? children : (
              <div className="mx-auto max-w-md rounded-xl border border-slate-200 bg-white p-8 text-center">
                <p className="text-base font-semibold text-navy-900">Akses ditolak</p>
                <p className="mt-1 text-sm text-slate-500">Peran {ROLES[role]} tidak memiliki izin untuk membuka halaman ini.</p>
                <Link href="/dashboard" className="mt-4 inline-block rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-medium text-white hover:bg-blue-700">Kembali ke Dashboard</Link>
              </div>
            )}
          </main>
        </div>
      </ToastProvider>
    </RoleCtx.Provider>
  );
}

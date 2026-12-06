"use client";
import { useMemo } from "react";
import Link from "next/link";
import { ringkasanApi } from "@/lib/api";
import { fmtDate, num, uniqueSorted } from "@/lib/format";
import { loadNilaiBundle } from "@/lib/loaders";
import { useResource } from "@/lib/hooks";
import { BarList, Button, Card, LineChart, PageHeader, StatCard } from "@/components/ui/Primitives";
import { ErrorState, Skeleton } from "@/components/ui/Feedback";
import Icon from "@/components/ui/Icon";
import { NAV, ROLES, useRole } from "@/components/layout/Shell";

const QUICK = [
  { href: "/mahasiswa", label: "Data Mahasiswa", icon: "users" },
  { href: "/dosen", label: "Data Dosen", icon: "user" },
  { href: "/mata-kuliah", label: "Mata Kuliah", icon: "book" },
  { href: "/krs", label: "Manajemen KRS", icon: "clipboard" },
  { href: "/nilai", label: "Manajemen Nilai", icon: "award" },
  { href: "/khs", label: "Lihat KHS", icon: "file" },
];

const loader = async () => {
  const [bundle, ringkasan] = await Promise.all([loadNilaiBundle(), ringkasanApi.list()]);
  return { ...bundle, ringkasan };
};

export default function DashboardPage() {
  const { data, error, loading, reload } = useResource(loader);
  const { role, user } = useRole();

  const view = useMemo(() => {
    if (!data) return null;
    const perSemester = new Map();
    data.krs.forEach((r) => perSemester.set(r.semester, (perSemester.get(r.semester) ?? 0) + 1));
    const semOrder = uniqueSorted([...perSemester.keys()]);
    const perProdi = new Map();
    data.mhs.forEach((m) => perProdi.set(m.program_studi, (perProdi.get(m.program_studi) ?? 0) + 1));
    const recent = [...data.krs].filter((r) => r.tanggal).sort((a, b) => new Date(b.tanggal) - new Date(a.tanggal));
    const ipsBy = new Map();
    data.ringkasan.filter((r) => num(r.total_sks_dinilai) > 0).forEach((r) => {
      const a = ipsBy.get(r.semester) ?? { sum: 0, n: 0 };
      ipsBy.set(r.semester, { sum: a.sum + Number(r.ips), n: a.n + 1 });
    });
    const hurufBars = ["A", "A-", "B+", "B", "B-", "C+", "C", "D", "E"]
      .map((h) => ({ label: h, value: data.nilai.filter((n) => n.nilai_huruf === h).length }))
      .filter((b) => b.value > 0);
    return {
      ipsPoints: uniqueSorted([...ipsBy.keys()]).map((k) => ({ label: k, value: ipsBy.get(k).sum / ipsBy.get(k).n })),
      hurufBars,
      semesterBars: semOrder.map((s) => ({ label: s, value: perSemester.get(s) })),
      prodiBars: [...perProdi.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value),
      recent: recent.slice(0, 6),
      aktif: recent[0]?.semester ?? "-",
      belumDinilai: Math.max(0, data.krs.length - new Set(data.nilai.map((n) => String(n.id_krs))).size),
    };
  }, [data]);

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Ringkasan data akademik yang tersimpan di database.">
        <Button variant="secondary" icon="refresh" onClick={reload} disabled={loading}>Muat ulang</Button>
      </PageHeader>

      <Card className="mb-6 overflow-hidden border-0 bg-navy-900 p-6 text-white">
        <p className="text-sm text-blue-200">Selamat datang di SIAKAD</p>
        <h2 className="mt-1 text-xl font-semibold sm:text-2xl">{user?.nama ? `${user.nama} (${ROLES[role]})` : `Masuk sebagai ${ROLES[role]}`}</h2>
        <p className="mt-2 max-w-xl text-sm text-blue-100/80">Kelola data akademik sesuai hak akses peran Anda.</p>
        <div className="mt-4 inline-flex items-center gap-2 rounded-lg bg-white/10 px-3 py-1.5 text-sm">
          <Icon name="cap" className="h-4 w-4" /> Semester aktif (KRS terbaru): <strong>{view?.aktif ?? "..."}</strong>
        </div>
      </Card>

      {loading && !data ? <Skeleton rows={4} /> : error && !data ? <ErrorState message={error} onRetry={reload} /> : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <StatCard label="Mahasiswa" value={data.mhs.length} icon="users" href="/mahasiswa" hint="Terdaftar" />
            <StatCard label="Dosen" value={data.dosens.length} icon="user" href="/dosen" hint="Terdaftar" />
            <StatCard label="Mata Kuliah" value={data.mks.length} icon="book" href="/mata-kuliah" hint="Tersedia" />
            <StatCard label="KRS" value={data.krs.length} icon="clipboard" href="/krs" hint={`${view.belumDinilai} belum dinilai`} />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-5">
              <h3 className="mb-4 text-sm font-semibold text-navy-900">Jumlah KRS per semester</h3>
              <BarList items={view.semesterBars} emptyText="Belum ada data KRS." />
            </Card>
            <Card className="p-5">
              <h3 className="mb-4 text-sm font-semibold text-navy-900">Mahasiswa per program studi</h3>
              <BarList items={view.prodiBars} emptyText="Belum ada data mahasiswa." />
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card className="p-5">
              <h3 className="mb-3 text-sm font-semibold text-navy-900">Rata-rata IPS per semester</h3>
              {view.ipsPoints.length ? <LineChart points={view.ipsPoints} /> : <p className="text-sm text-slate-400">Belum ada nilai yang tercatat.</p>}
            </Card>
            <Card className="p-5">
              <h3 className="mb-4 text-sm font-semibold text-navy-900">Distribusi nilai huruf</h3>
              <BarList items={view.hurufBars} emptyText="Belum ada nilai yang tercatat." />
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-5">
            <Card className="p-5 lg:col-span-3">
              <h3 className="mb-3 text-sm font-semibold text-navy-900">Pengisian KRS terbaru</h3>
              {view.recent.length === 0 ? <p className="text-sm text-slate-400">Belum ada aktivitas KRS tercatat.</p> : (
                <ul className="divide-y divide-slate-100">
                  {view.recent.map((r) => (
                    <li key={r.id_krs} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-900">{r.nama || r.nim}</p>
                        <p className="truncate text-slate-500">{r.kode_mk} - {r.nama_mk} | Semester {r.semester}</p>
                      </div>
                      <span className="shrink-0 text-xs text-slate-400">{fmtDate(r.tanggal)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card className="p-5 lg:col-span-2">
              <h3 className="mb-3 text-sm font-semibold text-navy-900">Akses cepat</h3>
              <div className="grid grid-cols-2 gap-2">
                {QUICK.filter((q) => NAV.find((n) => n.href === q.href)?.roles.includes(role)).map((q) => (
                  <Link key={q.href} href={q.href} className="flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-700 transition hover:border-blue-300 hover:bg-blue-50/50">
                    <Icon name={q.icon} className="h-4 w-4 text-blue-600" /> {q.label}
                  </Link>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}
    </>
  );
}

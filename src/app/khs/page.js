"use client";
import { useCallback, useMemo, useState } from "react";
import { khsApi, mahasiswaApi, ringkasanApi } from "@/lib/api";
import { fmtDec, num, pick, uniqueSorted } from "@/lib/format";
import { useResource } from "@/lib/hooks";
import { Alert, Badge, Button, Card, Field, PageHeader, inputCls } from "@/components/ui/Primitives";
import { EmptyState, ErrorState, Skeleton } from "@/components/ui/Feedback";
import DataTable from "@/components/tables/DataTable";
import { useRole } from "@/components/layout/Shell";

export default function KhsPage() {
  const { role, nim: myNim } = useRole();
  const [picked, setPicked] = useState("");
  const [sem, setSem] = useState("");
  const nim = role === "mahasiswa" ? myNim : picked;

  const loader = useCallback(async () => {
    const [mhs, rows, ringkasan] = await Promise.all([
      mahasiswaApi.list(),
      nim ? khsApi.list(nim) : Promise.resolve([]),
      nim ? ringkasanApi.list(nim) : Promise.resolve([]),
    ]);
    return { mhs, rows, ringkasan };
  }, [nim]);
  const { data, error, loading, reload } = useResource(loader);

  const view = useMemo(() => {
    if (!data || !nim) return null;
    const mhs = data.mhs.find((m) => String(m.nim) === String(nim));
    const first = data.rows[0];
    const items = data.rows.map((r) => ({
      semester: String(pick(r, ["semester"])),
      id: pick(r, ["id_krs"]),
      kode: pick(r, ["kode_mk"]),
      nama_mk: pick(r, ["nama_mk"]),
      sks: num(pick(r, ["sks"], 0)),
      angka: pick(r, ["nilai_angka"], ""),
      huruf: pick(r, ["nilai_huruf"], ""),
      bobot: pick(r, ["bobot_nilai"], ""),
      dosen: pick(r, ["nama_dosen"]),
    }));
    // IPS dan total SKS langsung dari v_ringkasan_akademik (tidak dihitung ulang)
    const rk = Object.fromEntries(data.ringkasan.map((r) => [String(pick(r, ["semester"])), r]));
    const groups = uniqueSorted(items.map((i) => i.semester)).map((s) => ({
      semester: s,
      list: items.filter((i) => i.semester === s),
      sks: num(pick(rk[s], ["total_sks_diambil"], 0)),
      dinilai: num(pick(rk[s], ["total_sks_dinilai"], 0)),
      ips: pick(rk[s], ["ips"], ""),
    }));
    return { nama: mhs?.nama ?? pick(first, ["nama_mahasiswa"], "-"), prodi: mhs?.program_studi ?? pick(first, ["program_studi"], "-"), angkatan: mhs?.angkatan, groups };
  }, [data, nim]);

  const shown = view?.groups.filter((g) => !sem || g.semester === sem) ?? [];
  const cols = [
    { key: "kode", label: "Kode", className: "font-mono text-xs" },
    { key: "nama_mk", label: "Mata Kuliah" },
    { key: "sks", label: "SKS" },
    { key: "angka", label: "Nilai Angka", render: (r) => fmtDec(r.angka) },
    { key: "huruf", label: "Huruf", render: (r) => (r.huruf ? <Badge tone="blue">{r.huruf}</Badge> : <Badge tone="amber">Belum dinilai</Badge>) },
    { key: "bobot", label: "Bobot", render: (r) => fmtDec(r.bobot) },
    { key: "dosen", label: "Dosen Pengampu", render: (r) => r.dosen || "-" },
  ];

  return (
    <>
      <PageHeader title="Kartu Hasil Studi (KHS)" subtitle="Hasil studi per semester dari view database.">
        <Button variant="secondary" icon="refresh" onClick={reload} disabled={loading}>Muat ulang</Button>
        <Button icon="printer" onClick={() => window.print()} disabled={!shown.length}>Cetak KHS</Button>
      </PageHeader>

      {loading && !data ? <Skeleton rows={4} /> : error && !data ? <ErrorState message={error} onRetry={reload} /> : (
        <div className="space-y-4">
          <div className="no-print grid gap-3 sm:grid-cols-2">
            {role === "mahasiswa" ? (
              !myNim && <Alert tone="amber">Akun Anda belum terhubung dengan data mahasiswa. Hubungi administrator.</Alert>
            ) : (
              <Field label="Mahasiswa">
                <select value={picked} onChange={(e) => { setPicked(e.target.value); setSem(""); }} className={inputCls()}>
                  <option value="">Pilih mahasiswa</option>
                  {data.mhs.map((m) => <option key={m.nim} value={String(m.nim)}>{m.nim} - {m.nama}</option>)}
                </select>
              </Field>
            )}
            {view && (
              <Field label="Semester">
                <select value={sem} onChange={(e) => setSem(e.target.value)} className={inputCls()}>
                  <option value="">Semua semester</option>
                  {view.groups.map((g) => <option key={g.semester} value={g.semester}>{g.semester}</option>)}
                </select>
              </Field>
            )}
          </div>

          {!nim ? <Card><EmptyState title="Pilih mahasiswa" description="KHS ditampilkan per mahasiswa." /></Card>
            : !shown.length ? <Card><EmptyState title="Belum ada data KHS" description="Mahasiswa ini belum memiliki KRS pada semester mana pun." /></Card>
            : (
              <Card className="print-area p-5 sm:p-6">
                <div className="border-b border-slate-200 pb-4 text-center">
                  <p className="text-xs uppercase tracking-widest text-slate-500">Sistem Informasi Akademik</p>
                  <h2 className="text-lg font-semibold text-navy-900">KARTU HASIL STUDI</h2>
                </div>
                <dl className="grid gap-x-8 gap-y-1 py-4 text-sm sm:grid-cols-2">
                  <div className="flex gap-2"><dt className="w-32 shrink-0 text-slate-500">Nama</dt><dd className="font-medium">{view.nama}</dd></div>
                  <div className="flex gap-2"><dt className="w-32 shrink-0 text-slate-500">NIM</dt><dd className="font-medium">{nim}</dd></div>
                  <div className="flex gap-2"><dt className="w-32 shrink-0 text-slate-500">Program Studi</dt><dd className="font-medium">{view.prodi}</dd></div>
                  <div className="flex gap-2"><dt className="w-32 shrink-0 text-slate-500">Angkatan</dt><dd className="font-medium">{view.angkatan ?? "-"}</dd></div>
                </dl>
                <div className="space-y-6">
                  {shown.map((g) => (
                    <section key={g.semester} className="break-inside-avoid">
                      <h3 className="mb-2 text-sm font-semibold text-navy-900">Semester {g.semester}</h3>
                      <DataTable columns={cols} rows={g.list} rowKey={(r) => r.id} paginate={false} />
                      <div className="mt-2 flex flex-wrap justify-end gap-x-6 gap-y-1 text-sm">
                        <span className="text-slate-500">SKS diambil: <strong className="text-slate-900">{g.sks}</strong></span>
                        <span className="text-slate-500">SKS dinilai: <strong className="text-slate-900">{g.dinilai}</strong></span>
                        <span className="text-slate-500">IPS: <strong className="text-slate-900">{g.dinilai ? fmtDec(g.ips) : "-"}</strong></span>
                      </div>
                    </section>
                  ))}
                </div>
              </Card>
            )}
        </div>
      )}
    </>
  );
}

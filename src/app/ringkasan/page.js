"use client";
import { useCallback, useMemo, useState } from "react";
import { mahasiswaApi, ringkasanApi } from "@/lib/api";
import { fmtDec, num, pick } from "@/lib/format";
import { useResource } from "@/lib/hooks";
import { Alert, Button, Card, Field, LineChart, PageHeader, StatCard, inputCls } from "@/components/ui/Primitives";
import { ErrorState, Skeleton } from "@/components/ui/Feedback";
import DataTable from "@/components/tables/DataTable";
import { useRole } from "@/components/layout/Shell";

export default function RingkasanPage() {
  const { role, nim: myNim } = useRole();
  const [picked, setPicked] = useState("");
  const nim = role === "mahasiswa" ? myNim : picked;

  const loader = useCallback(async () => {
    if (role === "mahasiswa" && !nim) return { mhs: [], rows: [] };
    const [mhs, rows] = await Promise.all([mahasiswaApi.list(), ringkasanApi.list(nim)]);
    return { mhs, rows };
  }, [nim, role]);
  const { data, error, loading, reload } = useResource(loader);

  const rows = useMemo(() => {
    if (!data) return [];
    return data.rows.map((r) => {
      const n = pick(r, ["nim"]);
      return {
        nim: n,
        nama: pick(r, ["nama_mahasiswa", "nama_mhs", "nama"], data.mhs.find((m) => String(m.nim) === String(n))?.nama ?? ""),
        semester: String(pick(r, ["semester"])),
        mk: num(pick(r, ["total_mata_kuliah", "jumlah_mk", "total_mk", "jumlah_mata_kuliah"], 0)),
        diambil: num(pick(r, ["total_sks_diambil", "sks_diambil", "total_sks"], 0)),
        dinilai: num(pick(r, ["total_sks_dinilai", "sks_dinilai"], 0)),
        ips: pick(r, ["ips", "ips_semester"], ""),
      };
    });
  }, [data]);

  const sum = (k) => rows.reduce((a, r) => a + r[k], 0);
  const chart = nim ? rows.filter((r) => r.dinilai > 0 && r.ips !== "" && !Number.isNaN(Number(r.ips))).map((r) => ({ label: r.semester, value: Number(r.ips) })) : [];
  const columns = [
    ...(nim ? [] : [{ key: "nim", label: "NIM", className: "font-mono text-xs" }, { key: "nama", label: "Mahasiswa" }]),
    { key: "semester", label: "Semester" },
    { key: "mk", label: "Mata Kuliah" },
    { key: "diambil", label: "SKS Diambil" },
    { key: "dinilai", label: "SKS Dinilai" },
    { key: "ips", label: "IPS", className: "font-semibold text-slate-900", render: (r) => fmtDec(r.ips) },
  ];

  return (
    <>
      <PageHeader title="Ringkasan Akademik" subtitle="Riwayat dan perkembangan akademik dari view database.">
        <Button variant="secondary" icon="refresh" onClick={reload} disabled={loading}>Muat ulang</Button>
      </PageHeader>

      {loading && !data ? <Skeleton rows={4} /> : error && !data ? <ErrorState message={error} onRetry={reload} /> : (
        <div className="space-y-4">
          {role === "mahasiswa" ? (!myNim && <Alert tone="amber">Akun Anda belum terhubung dengan data mahasiswa. Hubungi administrator.</Alert>) : (
            <div className="max-w-sm">
              <Field label="Mahasiswa">
                <select value={picked} onChange={(e) => setPicked(e.target.value)} className={inputCls()}>
                  <option value="">Semua mahasiswa{role === "dosen" ? " (mata kuliah Anda)" : ""}</option>
                  {data.mhs.map((m) => <option key={m.nim} value={String(m.nim)}>{m.nim} - {m.nama}</option>)}
                </select>
              </Field>
            </div>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard label="Total Mata Kuliah" value={sum("mk")} icon="book" />
            <StatCard label="Total SKS Diambil" value={sum("diambil")} icon="clipboard" />
            <StatCard label="Total SKS Dinilai" value={sum("dinilai")} icon="award" />
          </div>
          {chart.length > 0 && (
            <Card className="p-5">
              <h3 className="mb-2 text-sm font-semibold text-navy-900">Perkembangan IPS</h3>
              <LineChart points={chart} />
            </Card>
          )}
          <DataTable columns={columns} rows={rows} rowKey={(r) => `${r.nim}-${r.semester}`} emptyTitle="Belum ada ringkasan akademik" emptyDescription="Data muncul setelah KRS dan nilai tersedia." />
        </div>
      )}
    </>
  );
}

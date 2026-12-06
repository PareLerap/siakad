"use client";
import { useMemo, useState } from "react";
import { nilaiApi } from "@/lib/api";
import { fmtDec, uniqueSorted } from "@/lib/format";
import { loadNilaiBundle } from "@/lib/loaders";
import { useResource } from "@/lib/hooks";
import { Alert, Badge, Button, DetailList, Field, FilterSelect, IconButton, PageHeader, SearchInput, inputCls } from "@/components/ui/Primitives";
import { ErrorState, Skeleton, useToast } from "@/components/ui/Feedback";
import { ConfirmDialog, Modal } from "@/components/ui/Modal";
import DataTable from "@/components/tables/DataTable";
import { useRole } from "@/components/layout/Shell";

export default function NilaiPage() {
  const { data, error, loading, reload } = useResource(loadNilaiBundle);
  const toast = useToast();
  const { canGrade } = useRole();

  const [q, setQ] = useState("");
  const [sem, setSem] = useState("");
  const [status, setStatus] = useState("");
  const [row, setRow] = useState(null); // baris KRS yang sedang dinilai
  const [angka, setAngka] = useState("");
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);
  const [delRow, setDelRow] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const rows = useMemo(() => {
    if (!data) return [];
    const nMap = new Map(data.nilai.map((n) => [String(n.id_krs), n])); // satu KRS maksimal satu nilai
    return data.krs.map((k) => ({ ...k, nilai: nMap.get(String(k.id_krs)) ?? null }));
  }, [data]);
  const semesters = useMemo(() => uniqueSorted(rows.map((r) => r.semester)), [rows]);

  const filtered = useMemo(() => {
    const n = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (sem && r.semester !== sem) return false;
      if (status === "sudah" && !r.nilai) return false;
      if (status === "belum" && r.nilai) return false;
      return !n || `${r.nim} ${r.nama} ${r.nama_mk} ${r.kode_mk}`.toLowerCase().includes(n);
    });
  }, [rows, q, sem, status]);

  const open = (r) => { setRow(r); setAngka(r.nilai ? String(r.nilai.nilai_angka) : ""); setErr(""); };

  const submit = async (e) => {
    e.preventDefault();
    const v = angka.trim();
    if (v === "" || Number.isNaN(Number(v))) return setErr("Nilai angka wajib diisi dengan angka.");
    if (Number(v) < 0 || Number(v) > 100) return setErr("Nilai angka harus berada pada rentang 0 sampai 100.");
    setSaving(true); setErr("");
    try {
      // Hanya nilai angka yang dikirim; nilai huruf ditentukan oleh trigger database.
      const res = row.nilai ? await nilaiApi.update(row.nilai.id_nilai, { nilai_angka: Number(v) }) : await nilaiApi.create({ id_krs: row.id_krs, nilai_angka: Number(v) });
      toast.success(`Nilai tersimpan. Nilai huruf dari database: ${res.data?.nilai_huruf ?? "-"}`);
      setRow(null);
      reload();
    } catch (e2) {
      setErr(e2.message);
      toast.error(e2.message);
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await nilaiApi.remove(delRow.nilai.id_nilai);
      toast.success("Nilai berhasil dihapus");
      reload();
    } catch (e2) {
      toast.error(e2.message);
    } finally {
      setDeleting(false);
      setDelRow(null);
    }
  };

  const columns = [
    { key: "id_nilai", label: "ID Nilai", render: (r) => r.nilai?.id_nilai ?? "-", className: "font-mono text-xs" },
    { key: "id_krs", label: "ID KRS", className: "font-mono text-xs" },
    { key: "nim", label: "NIM", className: "font-mono text-xs" },
    { key: "nama", label: "Mahasiswa", className: "font-medium text-slate-900" },
    { key: "mk", label: "Mata Kuliah", render: (r) => `${r.kode_mk} - ${r.nama_mk}` },
    { key: "semester", label: "Semester" },
    { key: "angka", label: "Nilai Angka", render: (r) => (r.nilai ? fmtDec(r.nilai.nilai_angka) : "-") },
    { key: "huruf", label: "Huruf", render: (r) => (r.nilai ? <Badge tone="blue">{r.nilai.nilai_huruf}</Badge> : "-") },
    { key: "status", label: "Status", render: (r) => (r.nilai ? <Badge tone="green">Sudah dinilai</Badge> : <Badge tone="amber">Belum dinilai</Badge>) },
  ];

  return (
    <>
      <PageHeader title="Manajemen Nilai" subtitle="Input nilai angka; nilai huruf dikonversi otomatis oleh database.">
        <Button variant="secondary" icon="refresh" onClick={reload} disabled={loading}>Muat ulang</Button>
      </PageHeader>

      {loading && !data ? <Skeleton /> : error && !data ? <ErrorState message={error} onRetry={reload} /> : (
        <div className="space-y-4">
          {error && <Alert>{error}</Alert>}
          {!canGrade && <Alert tone="amber">Mode Mahasiswa hanya dapat melihat nilai. Pengelolaan nilai untuk Administrator dan Dosen.</Alert>}
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <SearchInput value={q} onChange={setQ} placeholder="Cari mahasiswa atau mata kuliah..." />
            <FilterSelect label="Semester" value={sem} onChange={setSem} options={semesters.map((s) => ({ value: s, label: s }))} />
            <FilterSelect label="Status" value={status} onChange={setStatus} options={[{ value: "sudah", label: "Sudah dinilai" }, { value: "belum", label: "Belum dinilai" }]} />
          </div>
          <DataTable
            columns={columns} rows={filtered} rowKey={(r) => r.id_krs}
            emptyTitle="Data tidak ditemukan" emptyDescription="Nilai dikelola berdasarkan data KRS. Pastikan KRS sudah tersedia."
            actions={canGrade ? (r) => (
              <>
                <IconButton icon={r.nilai ? "edit" : "plus"} label={r.nilai ? "Ubah nilai" : "Beri nilai"} onClick={() => open(r)} />
                {r.nilai && <IconButton icon="trash" label="Hapus nilai" tone="danger" onClick={() => setDelRow(r)} />}
              </>
            ) : undefined}
          />
        </div>
      )}

      <Modal
        open={!!row} onClose={() => !saving && setRow(null)} title={row?.nilai ? "Ubah Nilai" : "Beri Nilai"}
        footer={<><Button variant="secondary" onClick={() => setRow(null)} disabled={saving}>Batal</Button><Button type="submit" form="nilai-form" disabled={saving}>{saving ? "Menyimpan..." : "Simpan"}</Button></>}
      >
        {row && (
          <form id="nilai-form" onSubmit={submit} noValidate className="space-y-4">
            <DetailList items={[["Mahasiswa", `${row.nim} - ${row.nama}`], ["Mata Kuliah", `${row.kode_mk} - ${row.nama_mk}`], ["Semester", row.semester], ["ID KRS", row.id_krs]]} />
            {err && <Alert>{err}</Alert>}
            <Field label="Nilai Angka" required help="Rentang 0 sampai 100. Nilai huruf ditentukan otomatis oleh database.">
              <input type="number" min="0" max="100" step="0.01" value={angka} onChange={(e) => setAngka(e.target.value)} className={inputCls(!!err)} autoFocus />
            </Field>
          </form>
        )}
      </Modal>

      <ConfirmDialog open={!!delRow} title="Hapus Nilai" busy={deleting} onConfirm={confirmDelete} onCancel={() => setDelRow(null)}
        message={`Hapus nilai ${delRow?.nama ?? ""} untuk ${delRow?.nama_mk ?? ""}? KRS tetap ada dan kembali berstatus belum dinilai.`} />
    </>
  );
}

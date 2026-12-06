"use client";
import { useMemo, useState } from "react";
import { krsApi } from "@/lib/api";
import { MAX_SKS, byKey, fmtDate, uniqueSorted } from "@/lib/format";
import { loadKrsBundle } from "@/lib/loaders";
import { useResource } from "@/lib/hooks";
import { Alert, Badge, Button, Field, FilterSelect, IconButton, PageHeader, SearchInput, inputCls } from "@/components/ui/Primitives";
import { ErrorState, Skeleton, useToast } from "@/components/ui/Feedback";
import { ConfirmDialog, Modal } from "@/components/ui/Modal";
import DataTable from "@/components/tables/DataTable";
import { useRole } from "@/components/layout/Shell";

const SEM_RE = /^\d{4}\/\d{4} (Ganjil|Genap)$/;

export default function KrsPage() {
  const { data, error, loading, reload } = useResource(loadKrsBundle);
  const toast = useToast();
  const { role, nim: myNim, canKrs } = useRole();
  const isAdmin = role === "admin";

  const [q, setQ] = useState("");
  const [sem, setSem] = useState("");
  const [form, setForm] = useState(null); // {id?, nim, kode_mk, semester}
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [delRow, setDelRow] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const all = useMemo(() => data?.krs ?? [], [data]);
  const rows = useMemo(() => (role === "mahasiswa" ? all.filter((r) => String(r.nim) === String(myNim)) : all), [all, role, myNim]);
  const semesters = useMemo(() => uniqueSorted(all.map((r) => r.semester)), [all]);

  const filtered = useMemo(() => {
    const n = q.trim().toLowerCase();
    return rows.filter((r) => (!sem || r.semester === sem) && (!n || `${r.nim} ${r.nama} ${r.nama_mk} ${r.kode_mk}`.toLowerCase().includes(n)));
  }, [rows, q, sem]);

  const totals = useMemo(() => {
    const m = new Map();
    for (const r of filtered) {
      const k = `${r.nim}|${r.semester}`;
      m.set(k, { key: k, nim: r.nim, nama: r.nama, semester: r.semester, sks: (m.get(k)?.sks ?? 0) + r.sks, jumlah: (m.get(k)?.jumlah ?? 0) + 1 });
    }
    return [...m.values()];
  }, [filtered]);

  // Pengecekan langsung pada form (backend tetap sumber kebenaran).
  const check = useMemo(() => {
    if (!form || !data) return null;
    const mk = byKey(data.mks, "kode_mk")[form.kode_mk];
    const same = all.filter((r) => String(r.nim) === String(form.nim) && r.semester === form.semester.trim() && r.id_krs !== form.id);
    const existing = same.reduce((s, r) => s + r.sks, 0);
    const add = mk ? Number(mk.sks) : 0;
    const duplicate = !!form.kode_mk && same.some((r) => String(r.kode_mk) === String(form.kode_mk));
    return { existing, add, total: existing + add, duplicate, over: existing + add > MAX_SKS, ready: !!form.nim && !!mk && !!form.semester.trim() };
  }, [form, all, data]);

  const openCreate = () => { setFormError(""); setForm({ nim: role === "mahasiswa" ? myNim : "", kode_mk: "", semester: sem }); };
  const openEdit = (r) => { setFormError(""); setForm({ id: r.id_krs, nim: String(r.nim), kode_mk: String(r.kode_mk), semester: r.semester }); };

  const submit = async (e) => {
    e.preventDefault();
    if (!check?.ready) return setFormError("Mahasiswa, mata kuliah, dan semester wajib diisi.");
    if (!SEM_RE.test(form.semester.trim())) return setFormError("Format semester harus seperti 2026/2027 Ganjil atau 2026/2027 Genap.");
    if (check.duplicate) return setFormError("Mata kuliah sudah diambil pada semester yang sama.");
    if (check.over) return setFormError(`Total SKS melebihi batas ${MAX_SKS} SKS per semester.`);
    setSaving(true); setFormError("");
    const body = { nim: form.nim, kode_mk: form.kode_mk, semester: form.semester.trim() };
    try {
      if (form.id) await krsApi.update(form.id, body);
      else await krsApi.create(body);
      toast.success(form.id ? "KRS berhasil diperbarui" : "KRS berhasil ditambahkan");
      setForm(null);
      reload();
    } catch (err) {
      setFormError(err.message);
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await krsApi.remove(delRow.id_krs);
      toast.success("KRS berhasil dihapus");
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(false);
      setDelRow(null);
    }
  };

  const columns = [
    { key: "id_krs", label: "ID", className: "font-mono text-xs" },
    { key: "nim", label: "NIM", className: "font-mono text-xs" },
    { key: "nama", label: "Mahasiswa", className: "font-medium text-slate-900" },
    { key: "kode_mk", label: "Kode", className: "font-mono text-xs" },
    { key: "nama_mk", label: "Mata Kuliah" },
    { key: "sks", label: "SKS" },
    { key: "dosen", label: "Dosen Pengampu" },
    { key: "semester", label: "Semester" },
    { key: "tanggal", label: "Tanggal Isi", render: (r) => fmtDate(r.tanggal) },
  ];

  return (
    <>
      <PageHeader title="Manajemen KRS" subtitle={role === "mahasiswa" ? "KRS milik Anda." : "Kelola pengambilan mata kuliah mahasiswa."}>
        <Button variant="secondary" icon="refresh" onClick={reload} disabled={loading}>Muat ulang</Button>
        {canKrs && data && (isAdmin || myNim) && <Button icon="plus" onClick={openCreate}>Tambah KRS</Button>}
      </PageHeader>

      {loading && !data ? <Skeleton /> : error && !data ? <ErrorState message={error} onRetry={reload} /> : (
        <div className="space-y-4">
          {error && <Alert>{error}</Alert>}
          {role === "mahasiswa" && !myNim && <Alert tone="amber">Akun Anda belum terhubung dengan data mahasiswa. Hubungi administrator.</Alert>}
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <SearchInput value={q} onChange={setQ} placeholder="Cari mahasiswa atau mata kuliah..." />
            <FilterSelect label="Semester" value={sem} onChange={setSem} options={semesters.map((s) => ({ value: s, label: s }))} />
          </div>
          <DataTable
            columns={columns} rows={filtered} rowKey={(r) => r.id_krs}
            emptyTitle="Data KRS tidak ditemukan" emptyDescription="Ubah pencarian atau filter, atau tambahkan KRS baru."
            actions={canKrs ? (r) => (<>{isAdmin && <IconButton icon="edit" label="Edit" onClick={() => openEdit(r)} />}<IconButton icon="trash" label="Hapus" tone="danger" onClick={() => setDelRow(r)} /></>) : undefined}
          />
          {totals.length > 0 && (
            <>
              <h2 className="pt-2 text-sm font-semibold text-navy-900">Total SKS per mahasiswa per semester</h2>
              <DataTable
                pageSize={5} rowKey={(r) => r.key} rows={totals}
                columns={[
                  { key: "nim", label: "NIM", className: "font-mono text-xs" },
                  { key: "nama", label: "Mahasiswa" },
                  { key: "semester", label: "Semester" },
                  { key: "jumlah", label: "Jumlah MK" },
                  { key: "sks", label: "Total SKS", render: (r) => <Badge tone={r.sks > MAX_SKS ? "red" : "blue"}>{r.sks} / {MAX_SKS}</Badge> },
                ]}
              />
            </>
          )}
        </div>
      )}

      <Modal
        open={!!form} onClose={() => !saving && setForm(null)} title={form?.id ? "Edit KRS" : "Tambah KRS"}
        footer={<><Button variant="secondary" onClick={() => setForm(null)} disabled={saving}>Batal</Button><Button type="submit" form="krs-form" disabled={saving}>{saving ? "Menyimpan..." : "Simpan"}</Button></>}
      >
        {form && data && (
          <form id="krs-form" onSubmit={submit} className="space-y-4">
            {formError && <Alert>{formError}</Alert>}
            <Field label="Mahasiswa" required>
              <select value={form.nim} disabled={!isAdmin} onChange={(e) => setForm({ ...form, nim: e.target.value })} className={inputCls()}>
                <option value="">Pilih mahasiswa</option>
                {data.mhs.map((m) => <option key={m.nim} value={String(m.nim)}>{m.nim} - {m.nama}</option>)}
              </select>
            </Field>
            <Field label="Mata Kuliah" required>
              <select value={form.kode_mk} onChange={(e) => setForm({ ...form, kode_mk: e.target.value })} className={inputCls()}>
                <option value="">Pilih mata kuliah</option>
                {data.mks.map((m) => <option key={m.kode_mk} value={String(m.kode_mk)}>{m.kode_mk} - {m.nama_mk} ({m.sks} SKS)</option>)}
              </select>
            </Field>
            <Field label="Semester" required help="Format: 2026/2027 Ganjil atau 2026/2027 Genap">
              <input list="krs-sem" maxLength={20} placeholder="2026/2027 Ganjil" value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })} className={inputCls()} />
              <datalist id="krs-sem">{semesters.map((s) => <option key={s} value={s} />)}</datalist>
            </Field>
            {check?.ready && (
              <div className="rounded-lg bg-slate-50 p-3 text-sm">
                <div className="flex justify-between"><span className="text-slate-500">SKS semester ini (tersimpan)</span><span className="font-medium">{check.existing}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">SKS mata kuliah dipilih</span><span className="font-medium">+{check.add}</span></div>
                <div className="mt-1 flex justify-between border-t border-slate-200 pt-1"><span className="text-slate-700">Total setelah disimpan</span><Badge tone={check.over ? "red" : "green"}>{check.total} / {MAX_SKS} SKS</Badge></div>
              </div>
            )}
            {check?.duplicate && <Alert tone="amber">Mata kuliah sudah diambil pada semester yang sama.</Alert>}
            {check?.over && <Alert tone="amber">Total SKS melebihi batas {MAX_SKS} SKS per semester.</Alert>}
          </form>
        )}
      </Modal>

      <ConfirmDialog open={!!delRow} title="Hapus KRS" busy={deleting} onConfirm={confirmDelete} onCancel={() => setDelRow(null)}
        message={`Hapus KRS ${delRow?.id_krs ?? ""} (${delRow?.nama_mk || delRow?.kode_mk || ""} - ${delRow?.nama || delRow?.nim || ""})? Nilai yang terkait mungkin ikut terhapus atau menolak penghapusan sesuai aturan database.`} />
    </>
  );
}

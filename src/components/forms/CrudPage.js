"use client";
import { useMemo, useState } from "react";
import { useResource } from "@/lib/hooks";
import { Alert, Button, DetailList, Field, FilterSelect, IconButton, PageHeader, SearchInput, inputCls } from "@/components/ui/Primitives";
import { ErrorState, Skeleton, useToast } from "@/components/ui/Feedback";
import { ConfirmDialog, Modal } from "@/components/ui/Modal";
import DataTable from "@/components/tables/DataTable";
import { useRole } from "@/components/layout/Shell";

// Halaman CRUD generik. Semua konfigurasi diberikan dari halaman resource masing-masing.
export default function CrudPage({ title, subtitle, singular, idKey, loader, api, columns, fields, searchKeys, searchPlaceholder, filters, detail, writeRole = "admin" }) {
  const { data, error, loading, reload } = useResource(loader);
  const toast = useToast();
  const { role } = useRole();
  const canWrite = role === writeRole || role === "admin";

  const [q, setQ] = useState("");
  const [fv, setFv] = useState({});
  const [form, setForm] = useState(null); // { mode: 'create'|'edit', row, values }
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [saving, setSaving] = useState(false);
  const [viewRow, setViewRow] = useState(null);
  const [delRow, setDelRow] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const rows = data?.rows;
  const ctx = data?.ctx;
  const filterDefs = useMemo(() => (data ? filters?.(ctx, rows) ?? [] : []), [data, filters, ctx, rows]);
  const fieldDefs = useMemo(() => (data ? fields(ctx, rows) : []), [data, fields, ctx, rows]);

  const filtered = useMemo(() => {
    if (!rows) return [];
    const needle = q.trim().toLowerCase();
    return rows.filter((r) => {
      if (needle && !searchKeys.some((k) => String(r[k] ?? "").toLowerCase().includes(needle))) return false;
      return filterDefs.every((f) => !fv[f.name] || f.match(r, fv[f.name]));
    });
  }, [rows, q, fv, filterDefs, searchKeys]);

  const openCreate = () => {
    setErrors({}); setFormError("");
    setForm({ mode: "create", values: Object.fromEntries(fieldDefs.map((f) => [f.name, f.initial ?? ""])) });
  };
  const openEdit = (row) => {
    setErrors({}); setFormError("");
    setForm({ mode: "edit", row, values: Object.fromEntries(fieldDefs.map((f) => [f.name, row[f.name] ?? ""])) });
  };
  const setVal = (name, v) => setForm((f) => ({ ...f, values: { ...f.values, [name]: v } }));

  const submit = async (e) => {
    e.preventDefault();
    const edit = form.mode === "edit";
    const active = fieldDefs.filter((f) => !(edit && f.createOnly));
    const errs = {};
    for (const f of active) {
      const v = String(form.values[f.name] ?? "").trim();
      if (f.required !== false && !v) errs[f.name] = `${f.label} wajib diisi`;
      else if (v && f.maxLength && v.length > f.maxLength) errs[f.name] = `${f.label} maksimal ${f.maxLength} karakter`;
      else if (v && f.validate) {
        const m = f.validate(v, form.values);
        if (m) errs[f.name] = m;
      }
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const payload = Object.fromEntries(active.map((f) => [f.name, f.type === "number" ? Number(form.values[f.name]) : f.upper ? String(form.values[f.name]).trim().toUpperCase() : String(form.values[f.name]).trim()]));
    setSaving(true); setFormError("");
    try {
      if (edit) await api.update(form.row[idKey], payload);
      else await api.create(payload);
      toast.success(edit ? `${singular} berhasil diperbarui` : `${singular} berhasil ditambahkan`);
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
      await api.remove(delRow[idKey]);
      toast.success(`${singular} berhasil dihapus`);
      setDelRow(null);
      reload();
    } catch (err) {
      toast.error(err.message);
      setDelRow(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <PageHeader title={title} subtitle={subtitle}>
        <Button variant="secondary" icon="refresh" onClick={reload} disabled={loading}>Muat ulang</Button>
        {canWrite && data && <Button icon="plus" onClick={openCreate}>Tambah {singular}</Button>}
      </PageHeader>

      {loading && !data ? <Skeleton /> : error && !data ? <ErrorState message={error} onRetry={reload} /> : (
        <div className="space-y-4">
          {error && <Alert>{error}</Alert>}
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            <SearchInput value={q} onChange={setQ} placeholder={searchPlaceholder} />
            {filterDefs.map((f) => (
              <FilterSelect key={f.name} label={f.label} options={f.options} value={fv[f.name] ?? ""} onChange={(v) => setFv((s) => ({ ...s, [f.name]: v }))} />
            ))}
          </div>
          <div className={loading ? "opacity-60 transition-opacity" : "transition-opacity"}>
            <DataTable
              columns={columns(ctx)}
              rows={filtered}
              rowKey={(r) => r[idKey]}
              emptyTitle={rows.length ? "Data tidak ditemukan" : `Belum ada data ${singular.toLowerCase()}`}
              emptyDescription={rows.length ? "Ubah kata kunci pencarian atau filter." : "Data akan tampil di sini setelah ditambahkan."}
              actions={(r) => (
                <>
                  <IconButton icon="eye" label="Detail" onClick={() => setViewRow(r)} />
                  {canWrite && <IconButton icon="edit" label="Edit" onClick={() => openEdit(r)} />}
                  {canWrite && <IconButton icon="trash" label="Hapus" tone="danger" onClick={() => setDelRow(r)} />}
                </>
              )}
            />
          </div>
        </div>
      )}

      <Modal
        open={!!form}
        onClose={() => !saving && setForm(null)}
        title={form?.mode === "edit" ? `Edit ${singular}` : `Tambah ${singular}`}
        footer={
          <>
            <Button variant="secondary" onClick={() => setForm(null)} disabled={saving}>Batal</Button>
            <Button type="submit" form="crud-form" disabled={saving}>{saving ? "Menyimpan..." : "Simpan"}</Button>
          </>
        }
      >
        {form && (
          <form id="crud-form" onSubmit={submit} noValidate className="space-y-4">
            {formError && <Alert>{formError}</Alert>}
            {fieldDefs.map((f) => {
              const locked = form.mode === "edit" && f.createOnly;
              const listId = f.suggestions ? `dl-${f.name}` : undefined;
              return (
                <Field key={f.name} label={f.label} required={f.required !== false} error={errors[f.name]} help={locked ? "Tidak dapat diubah" : f.help}>
                  {f.options ? (
                    <select value={form.values[f.name]} disabled={locked} onChange={(e) => setVal(f.name, e.target.value)} className={inputCls(errors[f.name])}>
                      <option value="">Pilih {f.label.toLowerCase()}</option>
                      {f.options.map((o) => <option key={o.value} value={o.value} disabled={o.disabled}>{o.label}</option>)}
                    </select>
                  ) : (
                    <>
                      <input
                        type={f.type === "number" ? "number" : f.type || "text"}
                        list={listId}
                        min={f.min}
                        max={f.max}
                        maxLength={f.maxLength}
                        value={form.values[f.name]}
                        disabled={locked}
                        onChange={(e) => setVal(f.name, e.target.value)}
                        className={inputCls(errors[f.name])}
                      />
                      {listId && <datalist id={listId}>{f.suggestions.map((s) => <option key={s} value={s} />)}</datalist>}
                    </>
                  )}
                </Field>
              );
            })}
          </form>
        )}
      </Modal>

      <Modal open={!!viewRow} onClose={() => setViewRow(null)} title={`Detail ${singular}`} footer={<Button variant="secondary" onClick={() => setViewRow(null)}>Tutup</Button>}>
        {viewRow && <DetailList items={detail(viewRow, ctx)} />}
      </Modal>

      <ConfirmDialog
        open={!!delRow}
        title={`Hapus ${singular}`}
        message={`Anda yakin ingin menghapus ${singular.toLowerCase()} ${delRow?.[idKey] ?? ""}? Tindakan ini tidak dapat dibatalkan.`}
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDelRow(null)}
      />
    </>
  );
}

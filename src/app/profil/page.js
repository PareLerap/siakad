"use client";
import { useCallback, useState } from "react";
import { authApi, dbApi } from "@/lib/api";
import { fmtDate } from "@/lib/format";
import { useResource } from "@/lib/hooks";
import { Alert, Button, Card, DetailList, Field, PageHeader, inputCls } from "@/components/ui/Primitives";
import { Skeleton, useToast } from "@/components/ui/Feedback";
import { ROLES, useRole } from "@/components/layout/Shell";

function ChangePassword() {
  const toast = useToast();
  const [v, setV] = useState({ lama: "", baru: "", ulang: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setV((s) => ({ ...s, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    if (!v.lama || !v.baru) return setErr("Semua kolom wajib diisi.");
    if (v.baru.length < 8 || !/[A-Za-z]/.test(v.baru) || !/\d/.test(v.baru)) return setErr("Kata sandi baru minimal 8 karakter dan mengandung huruf serta angka.");
    if (v.baru !== v.ulang) return setErr("Konfirmasi kata sandi tidak sama.");
    setBusy(true);
    setErr("");
    try {
      await authApi.changePassword({ password_lama: v.lama, password_baru: v.baru });
      toast.success("Kata sandi berhasil diubah");
      setV({ lama: "", baru: "", ulang: "" });
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="p-5">
      <h3 className="mb-3 text-sm font-semibold text-navy-900">Ubah kata sandi</h3>
      <form onSubmit={submit} noValidate className="space-y-3">
        {err && <Alert>{err}</Alert>}
        <Field label="Kata sandi lama" required><input type="password" autoComplete="current-password" value={v.lama} onChange={set("lama")} maxLength={128} className={inputCls()} /></Field>
        <Field label="Kata sandi baru" required help="Minimal 8 karakter, huruf dan angka"><input type="password" autoComplete="new-password" value={v.baru} onChange={set("baru")} maxLength={128} className={inputCls()} /></Field>
        <Field label="Ulangi kata sandi baru" required><input type="password" autoComplete="new-password" value={v.ulang} onChange={set("ulang")} maxLength={128} className={inputCls()} /></Field>
        <Button type="submit" disabled={busy}>{busy ? "Menyimpan..." : "Simpan kata sandi"}</Button>
      </form>
    </Card>
  );
}

export default function ProfilPage() {
  const { user, role, logout } = useRole();
  const isAdmin = role === "admin";
  const loader = useCallback(async () => (isAdmin ? dbApi.test().catch((e) => ({ error: e.message })) : null), [isAdmin]);
  const { data: db, loading, reload } = useResource(loader);

  return (
    <>
      <PageHeader title="Profil Pengguna" subtitle="Informasi akun, keamanan, dan status sistem.">
        {isAdmin && <Button variant="secondary" icon="refresh" onClick={reload} disabled={loading}>Periksa ulang</Button>}
        <Button variant="secondary" icon="logout" onClick={logout}>Keluar</Button>
      </PageHeader>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="mb-3 text-sm font-semibold text-navy-900">Akun</h3>
          <DetailList items={[
            ["Nama", user.nama], ["Username", user.username], ["Email", user.email], ["Peran", ROLES[role]],
            ...(role === "mahasiswa" ? [["NIM", user.nim || "Belum terhubung"]] : []),
            ...(role === "dosen" ? [["NIDN", user.nidn || "Belum terhubung"]] : []),
          ]} />
        </Card>
        <ChangePassword />
        {isAdmin && (
          <Card className="p-5 lg:col-span-2">
            <h3 className="mb-3 text-sm font-semibold text-navy-900">Status backend</h3>
            {loading && !db ? <Skeleton rows={2} /> : db?.error ? <Alert>Database tidak dapat dihubungi: {db.error}</Alert> : (
              <DetailList items={[["Koneksi database", "Terhubung"], ["Waktu server DB", fmtDate(db?.data?.waktu)]]} />
            )}
          </Card>
        )}
      </div>
    </>
  );
}

"use client";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { authApi } from "@/lib/api";
import { Alert, Button, Field, inputCls } from "@/components/ui/Primitives";
import Icon from "@/components/ui/Icon";

function LoginForm() {
  const params = useSearchParams();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password) return setError("Username/email dan kata sandi wajib diisi.");
    setBusy(true);
    setError("");
    try {
      await authApi.login({ username: username.trim(), password });
      const next = params.get("next");
      // Hanya izinkan redirect ke path internal (cegah open redirect).
      window.location.assign(next && /^\/(?!\/)/.test(next) && !next.startsWith("/login") ? next : "/dashboard");
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {error && <Alert>{error}</Alert>}
      <Field label="Username atau email" required>
        <input autoFocus autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} maxLength={100} className={inputCls()} />
      </Field>
      <Field label="Kata sandi" required>
        <div className="relative">
          <input type={show ? "text" : "password"} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} maxLength={128} className={`${inputCls()} pr-16`} />
          <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded px-2 py-1 text-xs font-medium text-slate-500 hover:text-slate-800">
            {show ? "Sembunyikan" : "Tampilkan"}
          </button>
        </div>
      </Field>
      <Button type="submit" className="w-full" disabled={busy}>{busy ? "Memproses..." : "Masuk"}</Button>
    </form>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-navy-950 via-navy-900 to-navy-800 px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center text-center text-white">
          <span className="rounded-xl bg-blue-500 p-3"><Icon name="cap" className="h-7 w-7" /></span>
          <h1 className="mt-3 text-xl font-semibold">SIAKAD</h1>
          <p className="text-sm text-blue-100/70">Sistem Informasi Akademik Universitas Hasanuddin</p>
        </div>
        <div className="rounded-2xl bg-white p-6 shadow-xl">
          <h2 className="mb-4 text-base font-semibold text-navy-900">Masuk ke akun Anda</h2>
          <Suspense fallback={<p className="text-sm text-slate-500">Memuat...</p>}>
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </div>
  );
}

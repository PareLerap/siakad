// Layer komunikasi API. Seluruh komponen client memakai fungsi di file ini.
export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

const CONSTRAINTS = [
  [/uq_krs_mhs_mk_semester/, "Mata kuliah ini sudah diambil mahasiswa tersebut pada semester yang sama."],
  [/uq_nilai_id_krs/, "KRS ini sudah memiliki nilai. Gunakan menu ubah nilai."],
  [/mahasiswa_pkey/, "NIM sudah terdaftar."],
  [/dosen_pkey/, "NIDN sudah terdaftar."],
  [/mata_kuliah_pkey/, "Kode mata kuliah sudah digunakan."],
  [/email_key/, "Email sudah digunakan."],
  [/id_user_key/, "ID User tersebut sudah terhubung ke data lain."],
  [/username_key/, "Username sudah digunakan."],
  [/mata_kuliah_nidn_fkey/, "Dosen tidak ditemukan atau masih mengampu mata kuliah."],
  [/krs_nim_fkey/, "Mahasiswa tidak ditemukan atau masih memiliki KRS."],
  [/krs_kode_mk_fkey/, "Mata kuliah tidak ditemukan atau masih dipakai pada KRS."],
  [/nilai_id_krs_fkey/, "Data KRS tidak ditemukan."],
  [/id_user_fkey/, "ID User tidak ditemukan pada tabel users."],
];

export function friendlyMessage(msg, status) {
  const m = String(msg || "");
  for (const [re, text] of CONSTRAINTS) if (re.test(m)) return text;
  if (/melebihi batas maksimal 24 SKS/i.test(m)) return m.replace(/^Gagal:\s*/, "");
  if (/duplicate key|unique constraint/i.test(m)) return "Data sudah ada atau duplikat.";
  if (/foreign key/i.test(m)) return "Data terkait tidak valid, atau data masih digunakan oleh data lain.";
  if (/value too long/i.test(m)) return "Teks terlalu panjang untuk salah satu kolom.";
  if (/check constraint/i.test(m)) return "Data tidak memenuhi aturan validasi database.";
  if (!m) return status >= 500 ? "Terjadi kesalahan pada server." : "Permintaan gagal diproses.";
  return m;
}

async function request(url, { method = "GET", body } = {}) {
  let res;
  try {
    res = await fetch(url, {
      method,
      cache: "no-store",
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError("Tidak dapat terhubung ke server. Periksa koneksi dan coba lagi.");
  }
  let json = null;
  try {
    json = await res.json();
  } catch {
    /* body bukan JSON */
  }
  if (res.status === 401 && typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
    window.location.assign(`/login?next=${encodeURIComponent(window.location.pathname)}`);
  }
  if (!res.ok || json?.success === false) {
    throw new ApiError(friendlyMessage(json?.message, res.status), res.status);
  }
  return json ?? { success: true, data: null };
}

function resource(base) {
  const path = (id) => `${base}/${encodeURIComponent(id)}`;
  return {
    list: async () => (await request(base)).data ?? [],
    get: async (id) => (await request(path(id))).data,
    create: (body) => request(base, { method: "POST", body }),
    update: (id, body) => request(path(id), { method: "PUT", body }),
    remove: (id) => request(path(id), { method: "DELETE" }),
  };
}

export const mahasiswaApi = resource("/api/mahasiswa");
export const dosenApi = resource("/api/dosen");
export const mataKuliahApi = resource("/api/mata-kuliah");
export const krsApi = resource("/api/krs");
export const nilaiApi = resource("/api/nilai");

const withNim = (base, nim) => (nim ? `${base}?nim=${encodeURIComponent(nim)}` : base);
export const khsApi = { list: async (nim) => (await request(withNim("/api/khs", nim))).data ?? [] };
export const ringkasanApi = {
  list: async (nim) => (await request(withNim("/api/ringkasan-akademik", nim))).data ?? [],
};
export const usersApi = resource("/api/users");
export const authApi = {
  login: (body) => request("/api/auth/login", { method: "POST", body }),
  logout: () => request("/api/auth/logout", { method: "POST", body: {} }),
  changePassword: (body) => request("/api/auth/password", { method: "PUT", body }),
  // Mengembalikan null bila belum login (tidak melempar error dan tidak mengalihkan halaman).
  me: async () => {
    let res;
    try {
      res = await fetch("/api/auth/me", { cache: "no-store" });
    } catch {
      throw new ApiError("Tidak dapat terhubung ke server. Periksa koneksi dan coba lagi.");
    }
    if (res.status === 401) return null;
    const json = await res.json().catch(() => null);
    if (!res.ok || !json?.success) throw new ApiError(friendlyMessage(json?.message, res.status), res.status);
    return json.data;
  },
};
export const dbApi = { test: () => request("/api/test-db") };

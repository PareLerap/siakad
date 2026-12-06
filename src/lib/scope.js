// Pembatasan data per peran (dipakai oleh seluruh API akademik).
const DOSEN_STUDENTS = `SELECT k2.nim FROM krs k2 JOIN mata_kuliah mk2 ON mk2.kode_mk = k2.kode_mk WHERE mk2.nidn = `;

// Klausa WHERE untuk view/tabel yang memiliki kolom `nim`.
// dosen => mahasiswa yang mengambil mata kuliahnya; mahasiswa => dirinya sendiri.
export function nimScope(s, params, col = "nim") {
  if (s.role === "admin") return "TRUE";
  params.push(s.role === "dosen" ? s.nidn ?? "" : s.nim ?? "");
  const p = `$${params.length}`;
  return s.role === "dosen" ? `${col} IN (${DOSEN_STUDENTS}${p})` : `${col} = ${p}`;
}

// Klausa WHERE untuk view yang memiliki kolom `nidn` dan `nim` (KRS): dosen hanya baris mata kuliah miliknya.
export function krsScope(s, params) {
  if (s.role === "admin") return "TRUE";
  params.push(s.role === "dosen" ? s.nidn ?? "" : s.nim ?? "");
  return s.role === "dosen" ? `nidn = $${params.length}` : `nim = $${params.length}`;
}

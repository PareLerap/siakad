
import pool from "@/lib/db";

async function getStatistics() {
  const [mahasiswa, dosen, mataKuliah, krs] = await Promise.all([
    pool.query("SELECT COUNT(*) FROM mahasiswa"),
    pool.query("SELECT COUNT(*) FROM dosen"),
    pool.query("SELECT COUNT(*) FROM mata_kuliah"),
    pool.query("SELECT COUNT(*) FROM krs"),
  ]);

  return {
    mahasiswa: Number(mahasiswa.rows[0].count),
    dosen: Number(dosen.rows[0].count),
    mataKuliah: Number(mataKuliah.rows[0].count),
    krs: Number(krs.rows[0].count),
  };
}

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  let statistics = {
    mahasiswa: 0,
    dosen: 0,
    mataKuliah: 0,
    krs: 0,
  };

  let error = null;

  try {
    statistics = await getStatistics();
  } catch (err) {
    console.error("Dashboard error:", err.message);
    error = "Gagal mengambil data dari database.";
  }

  const cards = [
    {
      title: "Total Mahasiswa",
      value: statistics.mahasiswa,
      description: "Mahasiswa terdaftar",
      color: "text-blue-600",
    },
    {
      title: "Total Dosen",
      value: statistics.dosen,
      description: "Dosen terdaftar",
      color: "text-green-600",
    },
    {
      title: "Mata Kuliah",
      value: statistics.mataKuliah,
      description: "Mata kuliah tersedia",
      color: "text-purple-600",
    },
    {
      title: "Total KRS",
      value: statistics.krs,
      description: "Pengisian KRS",
      color: "text-orange-600",
    },
  ];

  return (
    <main className="min-h-screen bg-gray-100 p-6 md:p-10">
      <div className="mx-auto max-w-7xl">

        <header className="mb-8">
          <p className="text-sm font-semibold uppercase tracking-wider text-blue-600">
            Sistem Informasi Akademik
          </p>

          <h1 className="mt-2 text-3xl font-bold text-gray-900">
            Dashboard Admin
          </h1>

          <p className="mt-2 text-gray-500">
            Ringkasan informasi akademik.
          </p>
        </header>

        {error && (
          <div className="mb-6 rounded-lg bg-red-100 p-4 text-red-700">
            {error}
          </div>
        )}

        <section className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((card) => (
            <div
              key={card.title}
              className="rounded-xl bg-white p-6 shadow-sm"
            >
              <h2 className="text-sm font-medium text-gray-500">
                {card.title}
              </h2>

              <p className={`mt-4 text-4xl font-bold ${card.color}`}>
                {card.value.toLocaleString("id-ID")}
              </p>

              <p className="mt-2 text-sm text-gray-400">
                {card.description}
              </p>
            </div>
          ))}
        </section>

        <section className="mt-8 rounded-xl bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-gray-900">
            Informasi Akademik
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            Dashboard ini menampilkan statistik yang diambil
            langsung dari database PostgreSQL.
          </p>
        </section>

      </div>
    </main>
  );
}

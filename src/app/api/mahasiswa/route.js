
import pool from "@/lib/db";

export const dynamic = "force-dynamic";

// GET: Mengambil seluruh data mahasiswa
export async function GET() {
  try {
    const result = await pool.query(
      `SELECT nim, id_user, nama, program_studi, angkatan, email
       FROM mahasiswa
       ORDER BY nim ASC`
    );

    return Response.json({
      success: true,
      message: "Data mahasiswa berhasil diambil",
      data: result.rows,
    });
  } catch (error) {
    console.error("GET mahasiswa:", error);

    return Response.json(
      { success: false, message: "Gagal mengambil data mahasiswa" },
      { status: 500 }
    );
  }
}

// POST: Menambahkan mahasiswa
export async function POST(request) {
  try {
    const body = await request.json();

    const { nim, id_user, nama, program_studi, angkatan, email } = body;

    if (
      !nim ||
      !id_user ||
      !nama ||
      !program_studi ||
      !angkatan ||
      !email
    ) {
      return Response.json(
        { success: false, message: "Semua data wajib diisi" },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `INSERT INTO mahasiswa
       (nim, id_user, nama, program_studi, angkatan, email)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING nim, id_user, nama, program_studi, angkatan, email`,
      [nim, id_user, nama, program_studi, angkatan, email]
    );

    return Response.json(
      {
        success: true,
        message: "Mahasiswa berhasil ditambahkan",
        data: result.rows[0],
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST mahasiswa:", error);

    if (error.code === "23505") {
      return Response.json(
        { success: false, message: "NIM atau ID User sudah terdaftar" },
        { status: 409 }
      );
    }

    if (error.code === "23503") {
      return Response.json(
        { success: false, message: "ID User tidak ditemukan" },
        { status: 400 }
      );
    }

    return Response.json(
      { success: false, message: "Gagal menambahkan mahasiswa" },
      { status: 500 }
    );
  }
}

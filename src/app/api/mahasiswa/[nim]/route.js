
import pool from "@/lib/db";

// GET: Mengambil detail mahasiswa
export async function GET(request, { params }) {
  try {
    const { nim } = await params;

    const result = await pool.query(
      `SELECT nim, id_user, nama, program_studi, angkatan, email
       FROM mahasiswa WHERE nim = $1`,
      [nim]
    );

    if (result.rows.length === 0) {
      return Response.json(
        { success: false, message: "Mahasiswa tidak ditemukan" },
        { status: 404 }
      );
    }

    return Response.json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    console.error("GET detail mahasiswa:", error);

    return Response.json(
      { success: false, message: "Gagal mengambil detail mahasiswa" },
      { status: 500 }
    );
  }
}

// PUT: Mengubah data mahasiswa
export async function PUT(request, { params }) {
  try {
    const { nim } = await params;
    const body = await request.json();

    const { nama, program_studi, angkatan, email } = body;

    if (!nama || !program_studi || !angkatan || !email) {
      return Response.json(
        { success: false, message: "Semua data wajib diisi" },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `UPDATE mahasiswa
       SET nama = $1, program_studi = $2,
           angkatan = $3, email = $4
       WHERE nim = $5
       RETURNING nim, id_user, nama, program_studi, angkatan, email`,
      [nama, program_studi, angkatan, email, nim]
    );

    if (result.rows.length === 0) {
      return Response.json(
        { success: false, message: "Mahasiswa tidak ditemukan" },
        { status: 404 }
      );
    }

    return Response.json({
      success: true,
      message: "Data mahasiswa berhasil diperbarui",
      data: result.rows[0],
    });
  } catch (error) {
    console.error("PUT mahasiswa:", error);

    return Response.json(
      { success: false, message: "Gagal memperbarui data mahasiswa" },
      { status: 500 }
    );
  }
}

// DELETE: Menghapus mahasiswa
export async function DELETE(request, { params }) {
  try {
    const { nim } = await params;

    const result = await pool.query(
      "DELETE FROM mahasiswa WHERE nim = $1 RETURNING nim",
      [nim]
    );

    if (result.rows.length === 0) {
      return Response.json(
        { success: false, message: "Mahasiswa tidak ditemukan" },
        { status: 404 }
      );
    }

    return Response.json({
      success: true,
      message: "Mahasiswa berhasil dihapus",
    });
  } catch (error) {
    console.error("DELETE mahasiswa:", error);

    if (error.code === "23503") {
      return Response.json(
        {
          success: false,
          message: "Mahasiswa masih memiliki data akademik terkait",
        },
        { status: 409 }
      );
    }

    return Response.json(
      { success: false, message: "Gagal menghapus mahasiswa" },
      { status: 500 }
    );
  }
}

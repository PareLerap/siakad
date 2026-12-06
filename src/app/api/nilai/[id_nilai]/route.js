
import { NextResponse } from "next/server";
import pool from "@/lib/db";

export async function GET(request, { params }) {
  try {
    const { id_nilai } = await params;

    const result = await pool.query(
      "SELECT * FROM nilai WHERE id_nilai = $1",
      [id_nilai]
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Data nilai tidak ditemukan" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}

export async function PUT(request, { params }) {
  try {
    const { id_nilai } = await params;
    const { nilai_angka, nilai_huruf } = await request.json();

    if (nilai_angka === undefined || !nilai_huruf) {
      return NextResponse.json(
        { success: false, message: "Nilai angka dan huruf wajib diisi" },
        { status: 400 }
      );
    }

    const result = await pool.query(
      "UPDATE nilai SET nilai_angka = $1, nilai_huruf = $2, updated_at = CURRENT_TIMESTAMP WHERE id_nilai = $3 RETURNING *",
      [nilai_angka, nilai_huruf, id_nilai]
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Data nilai tidak ditemukan" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Nilai berhasil diperbarui",
      data: result.rows[0],
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const { id_nilai } = await params;

    const result = await pool.query(
      "DELETE FROM nilai WHERE id_nilai = $1 RETURNING *",
      [id_nilai]
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Data nilai tidak ditemukan" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Nilai berhasil dihapus",
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}

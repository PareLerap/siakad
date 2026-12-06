
import { NextResponse } from "next/server";
import pool from "@/lib/db";

export async function GET(request, { params }) {
  try {
    const { id_krs } = await params;

    const result = await pool.query(
      "SELECT * FROM v_krs_lengkap WHERE id_krs = $1",
      [id_krs]
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Data KRS tidak ditemukan" },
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
    const { id_krs } = await params;
    const { nim, kode_mk, semester } = await request.json();

    if (!nim || !kode_mk || !semester) {
      return NextResponse.json(
        { success: false, message: "Semua data wajib diisi" },
        { status: 400 }
      );
    }

    const result = await pool.query(
      "UPDATE krs SET nim = $1, kode_mk = $2, semester = $3 WHERE id_krs = $4 RETURNING *",
      [nim, kode_mk, semester, id_krs]
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Data KRS tidak ditemukan" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Data KRS berhasil diperbarui",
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
    const { id_krs } = await params;

    const result = await pool.query(
      "DELETE FROM krs WHERE id_krs = $1 RETURNING *",
      [id_krs]
    );

    if (result.rows.length === 0) {
      return NextResponse.json(
        { success: false, message: "Data KRS tidak ditemukan" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Data KRS berhasil dihapus",
    });
  } catch (error) {
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}
